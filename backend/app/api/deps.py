from typing import Optional, AsyncGenerator
from fastapi import Depends, HTTPException, status, Header
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db, AsyncSessionLocal
from app.core.security import decode_token
from app.services.auth import AuthService
from app.models.user import User
import structlog

logger = structlog.get_logger()


async def get_current_user(
    authorization: Optional[str] = Header(None),
    db: AsyncSession = Depends(get_db)
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = authorization.split(" ")[1]
    auth_service = AuthService(db)
    user = await auth_service.verify_token(token)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user"
        )
    
    return user


async def get_current_user_optional(
    authorization: Optional[str] = Header(None),
    db: AsyncSession = Depends(get_db)
) -> Optional[User]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    
    token = authorization.split(" ")[1]
    auth_service = AuthService(db)
    return await auth_service.verify_token(token)


async def get_auth_service(db: AsyncSession = Depends(get_db)) -> AuthService:
    return AuthService(db)


async def get_review_service(db: AsyncSession = Depends(get_db)):
    from app.services.review import ReviewService
    return ReviewService(db)


async def get_project_service(db: AsyncSession = Depends(get_db)):
    from app.services.project import ProjectService
    return ProjectService(db)


async def get_chat_service(db: AsyncSession = Depends(get_db)):
    from app.services.chat import ChatService
    return ChatService(db)


async def get_code_review_service():
    from app.services.code_review import CodeReviewService
    return CodeReviewService()


async def get_tutor_service():
    from app.services.tutor import AITutorService
    return AITutorService()


def require_role(allowed_roles: list):
    async def role_checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions"
            )
        return user
    return role_checker


require_admin = require_role(["admin"])
require_premium = require_role(["premium", "admin"])