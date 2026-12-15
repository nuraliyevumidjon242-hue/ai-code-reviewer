from typing import Optional, Dict, Any, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from datetime import datetime, timedelta
import httpx
import secrets
from app.core.security import (
    verify_password, 
    get_password_hash, 
    create_access_token, 
    decode_token,
    create_email_verification_token,
    create_password_reset_token
)
from app.core.config import settings
from app.models.user import User, UserRole, AuthProvider, UsageLimit, Subscription
from app.schemas.auth import UserCreate, UserUpdate, OAuthCallbackRequest
import structlog

logger = structlog.get_logger()


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def register(self, user_data: UserCreate) -> Tuple[User, str]:
        # Check if user exists
        existing = await self.get_user_by_email(user_data.email)
        if existing:
            raise ValueError("Email already registered")
        
        # Create user
        hashed_password = get_password_hash(user_data.password) if user_data.password else None
        
        user = User(
            email=user_data.email,
            username=user_data.username,
            full_name=user_data.full_name,
            hashed_password=hashed_password,
            auth_provider=user_data.auth_provider,
            language=user_data.language,
            skill_level=user_data.skill_level,
            is_verified=user_data.auth_provider != AuthProvider.EMAIL,
        )
        
        self.db.add(user)
        await self.db.flush()
        
        # Create usage limits
        usage_limit = UsageLimit(user_id=user.id)
        self.db.add(usage_limit)
        
        # Create free subscription
        subscription = Subscription(
            user_id=user.id,
            plan="free",
            status="active"
        )
        self.db.add(subscription)
        
        await self.db.commit()
        await self.db.refresh(user)
        
        token = create_access_token({"sub": str(user.id), "email": user.email})
        return user, token

    async def login(self, email: str, password: str) -> Tuple[User, str]:
        user = await self.get_user_by_email(email)
        if not user:
            raise ValueError("Invalid credentials")
        
        if not user.hashed_password:
            raise ValueError("This account uses OAuth. Please login with Google or GitHub.")
        
        if not verify_password(password, user.hashed_password):
            raise ValueError("Invalid credentials")
        
        if not user.is_active:
            raise ValueError("Account is deactivated")
        
        user.last_login = datetime.utcnow()
        await self.db.commit()
        
        token = create_access_token({"sub": str(user.id), "email": user.email})
        return user, token

    async def oauth_login(self, provider: str, code: str) -> Tuple[User, str]:
        if provider == "google":
            user_info = await self._get_google_user_info(code)
        elif provider == "github":
            user_info = await self._get_github_user_info(code)
        else:
            raise ValueError("Unsupported OAuth provider")
        
        # Check if user exists with this provider
        user = await self.get_user_by_provider(provider, user_info["provider_id"])
        
        if not user:
            # Check if email exists
            user = await self.get_user_by_email(user_info["email"])
            if user:
                # Link OAuth to existing account
                user.auth_provider = AuthProvider(provider)
                user.provider_id = user_info["provider_id"]
                if user_info.get("avatar_url"):
                    user.avatar_url = user_info["avatar_url"]
                user.is_verified = True
            else:
                # Create new user
                user = User(
                    email=user_info["email"],
                    username=user_info.get("username"),
                    full_name=user_info.get("name"),
                    avatar_url=user_info.get("avatar_url"),
                    auth_provider=AuthProvider(provider),
                    provider_id=user_info["provider_id"],
                    is_verified=True,
                )
                self.db.add(user)
                await self.db.flush()
                
                # Create usage limits and subscription
                usage_limit = UsageLimit(user_id=user.id)
                subscription = Subscription(user_id=user.id, plan="free", status="active")
                self.db.add_all([usage_limit, subscription])
        
        user.last_login = datetime.utcnow()
        await self.db.commit()
        await self.db.refresh(user)
        
        token = create_access_token({"sub": str(user.id), "email": user.email})
        return user, token

    async def _get_google_user_info(self, code: str) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            # Exchange code for tokens
            token_response = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "code": code,
                    "client_id": settings.GOOGLE_CLIENT_ID,
                    "client_secret": settings.GOOGLE_CLIENT_SECRET,
                    "redirect_uri": f"{settings.FRONTEND_URL}/auth/callback/google",
                    "grant_type": "authorization_code",
                }
            )
            token_data = token_response.json()
            
            if "error" in token_data:
                raise ValueError(f"Google OAuth failed: {token_data['error']}")
            
            # Get user info
            user_response = await client.get(
                "https://www.googleapis.com/oauth2/v2/userinfo",
                headers={"Authorization": f"Bearer {token_data['access_token']}"}
            )
            user_data = user_response.json()
            
            return {
                "provider_id": user_data["id"],
                "email": user_data["email"],
                "name": user_data.get("name"),
                "username": user_data["email"].split("@")[0],
                "avatar_url": user_data.get("picture"),
            }

    async def _get_github_user_info(self, code: str) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            # Exchange code for token
            token_response = await client.post(
                "https://github.com/login/oauth/access_token",
                data={
                    "code": code,
                    "client_id": settings.GITHUB_CLIENT_ID,
                    "client_secret": settings.GITHUB_CLIENT_SECRET,
                    "redirect_uri": f"{settings.FRONTEND_URL}/auth/callback/github",
                },
                headers={"Accept": "application/json"}
            )
            token_data = token_response.json()
            
            if "error" in token_data:
                raise ValueError(f"GitHub OAuth failed: {token_data['error']}")
            
            # Get user info
            user_response = await client.get(
                "https://api.github.com/user",
                headers={"Authorization": f"Bearer {token_data['access_token']}"}
            )
            user_data = user_response.json()
            
            # Get email if not public
            email = user_data.get("email")
            if not email:
                email_response = await client.get(
                    "https://api.github.com/user/emails",
                    headers={"Authorization": f"Bearer {token_data['access_token']}"}
                )
                emails = email_response.json()
                primary_email = next((e for e in emails if e.get("primary")), None)
                email = primary_email.get("email") if primary_email else f"{user_data['login']}@github.local"
            
            return {
                "provider_id": str(user_data["id"]),
                "email": email,
                "name": user_data.get("name"),
                "username": user_data["login"],
                "avatar_url": user_data.get("avatar_url"),
            }

    async def get_user_by_email(self, email: str) -> Optional[User]:
        result = await self.db.execute(
            select(User).where(User.email == email)
        )
        return result.scalar_one_or_none()

    async def get_user_by_id(self, user_id: int) -> Optional[User]:
        result = await self.db.execute(
            select(User).where(User.id == user_id)
        )
        return result.scalar_one_or_none()

    async def get_user_by_provider(self, provider: str, provider_id: str) -> Optional[User]:
        result = await self.db.execute(
            select(User).where(
                User.auth_provider == AuthProvider(provider),
                User.provider_id == provider_id
            )
        )
        return result.scalar_one_or_none()

    async def update_user(self, user_id: int, user_data: UserUpdate) -> Optional[User]:
        user = await self.get_user_by_id(user_id)
        if not user:
            return None
        
        for field, value in user_data.model_dump(exclude_unset=True).items():
            setattr(user, field, value)
        
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def change_password(self, user_id: int, current_password: str, new_password: str) -> bool:
        user = await self.get_user_by_id(user_id)
        if not user or not user.hashed_password:
            return False
        
        if not verify_password(current_password, user.hashed_password):
            return False
        
        user.hashed_password = get_password_hash(new_password)
        await self.db.commit()
        return True

    async def verify_token(self, token: str) -> Optional[User]:
        payload = decode_token(token)
        if not payload:
            return None
        
        user_id = payload.get("sub")
        if not user_id:
            return None
        
        return await self.get_user_by_id(int(user_id))

    async def request_password_reset(self, email: str) -> bool:
        user = await self.get_user_by_email(email)
        if not user or user.auth_provider != AuthProvider.EMAIL:
            return False  # Don't reveal if email exists
        
        token = create_password_reset_token(email)
        # In production, send email with token
        logger.info("password_reset_requested", email=email, token=token)
        return True

    async def reset_password(self, token: str, new_password: str) -> bool:
        payload = decode_token(token)
        if not payload or payload.get("type") != "password_reset":
            return False
        
        email = payload.get("sub")
        user = await self.get_user_by_email(email)
        if not user:
            return False
        
        user.hashed_password = get_password_hash(new_password)
        await self.db.commit()
        return True

    async def check_usage_limit(self, user_id: int, action: str) -> Tuple[bool, Dict[str, Any]]:
        """Check if user has remaining quota for action"""
        result = await self.db.execute(
            select(UsageLimit).where(UsageLimit.user_id == user_id)
        )
        usage = result.scalar_one_or_none()
        
        if not usage:
            return True, {"remaining": 999, "limit": 999}
        
        # Reset daily if needed
        now = datetime.utcnow()
        if now - usage.last_reset_daily > timedelta(days=1):
            usage.daily_reviews = 0
            usage.daily_chat_messages = 0
            usage.last_reset_daily = now
        
        # Reset monthly if needed
        if now - usage.last_reset_monthly > timedelta(days=30):
            usage.monthly_reviews = 0
            usage.monthly_chat_messages = 0
            usage.last_reset_monthly = now
        
        await self.db.commit()
        
        if action == "review":
            remaining = usage.daily_limit_reviews - usage.daily_reviews
            return remaining > 0, {"remaining": max(0, remaining), "limit": usage.daily_limit_reviews}
        elif action == "chat":
            remaining = usage.daily_limit_chat - usage.daily_chat_messages
            return remaining > 0, {"remaining": max(0, remaining), "limit": usage.daily_limit_chat}
        
        return True, {"remaining": 999, "limit": 999}

    async def increment_usage(self, user_id: int, action: str) -> None:
        result = await self.db.execute(
            select(UsageLimit).where(UsageLimit.user_id == user_id)
        )
        usage = result.scalar_one_or_none()
        
        if not usage:
            return
        
        if action == "review":
            usage.daily_reviews += 1
            usage.monthly_reviews += 1
        elif action == "chat":
            usage.daily_chat_messages += 1
            usage.monthly_chat_messages += 1
        
        await self.db.commit()