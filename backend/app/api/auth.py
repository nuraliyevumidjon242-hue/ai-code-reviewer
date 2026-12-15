from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user, get_auth_service, get_current_user_optional
from app.schemas.auth import (
    UserResponse, Token, LoginRequest, RegisterRequest,
    UserUpdate, ChangePasswordRequest, OAuthCallbackRequest
)
from app.services.auth import AuthService
from app.core.config import settings
import structlog

logger = structlog.get_logger()

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=Token)
async def register(
    user_data: RegisterRequest,
    auth_service: AuthService = Depends(get_auth_service)
):
    try:
        user, token = await auth_service.register(user_data)
        return Token(access_token=token, user=UserResponse.model_validate(user))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/login", response_model=Token)
async def login(
    credentials: LoginRequest,
    auth_service: AuthService = Depends(get_auth_service)
):
    try:
        user, token = await auth_service.login(credentials.email, credentials.password)
        return Token(access_token=token, user=UserResponse.model_validate(user))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


@router.patch("/me", response_model=UserResponse)
async def update_me(
    user_data: UserUpdate,
    current_user: User = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service)
):
    user = await auth_service.update_user(current_user.id, user_data)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return UserResponse.model_validate(user)


@router.post("/change-password")
async def change_password(
    password_data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service)
):
    success = await auth_service.change_password(
        current_user.id,
        password_data.current_password,
        password_data.new_password
    )
    if not success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid current password")
    return {"message": "Password changed successfully"}


@router.get("/google")
async def google_oauth():
    """Redirect to Google OAuth"""
    google_auth_url = (
        "https://accounts.google.com/o/oauth2/v2/auth"
        f"?client_id={settings.GOOGLE_CLIENT_ID}"
        f"&redirect_uri={settings.FRONTEND_URL}/auth/callback/google"
        "&response_type=code"
        "&scope=openid%20email%20profile"
        "&access_type=offline"
        "&prompt=consent"
    )
    return {"auth_url": google_auth_url}


@router.get("/github")
async def github_oauth():
    """Redirect to GitHub OAuth"""
    github_auth_url = (
        "https://github.com/login/oauth/authorize"
        f"?client_id={settings.GITHUB_CLIENT_ID}"
        f"&redirect_uri={settings.FRONTEND_URL}/auth/callback/github"
        "&scope=read:user%20user:email"
    )
    return {"auth_url": github_auth_url}


@router.post("/callback/{provider}", response_model=Token)
async def oauth_callback(
    provider: str,
    callback_data: OAuthCallbackRequest,
    auth_service: AuthService = Depends(get_auth_service)
):
    if provider not in ["google", "github"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported provider")
    
    try:
        user, token = await auth_service.oauth_login(provider, callback_data.code)
        return Token(access_token=token, user=UserResponse.model_validate(user))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/logout")
async def logout():
    # In a stateless JWT system, logout is handled client-side
    # For server-side sessions or token blacklisting, implement here
    return {"message": "Logged out successfully"}


@router.post("/forgot-password")
async def forgot_password(
    email: str,
    auth_service: AuthService = Depends(get_auth_service)
):
    await auth_service.request_password_reset(email)
    # Always return success to prevent email enumeration
    return {"message": "If the email exists, a reset link has been sent"}


@router.post("/reset-password")
async def reset_password(
    token: str,
    new_password: str,
    auth_service: AuthService = Depends(get_auth_service)
):
    success = await auth_service.reset_password(token, new_password)
    if not success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")
    return {"message": "Password reset successfully"}