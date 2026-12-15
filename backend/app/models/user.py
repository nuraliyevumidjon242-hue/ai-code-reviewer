import enum

from sqlalchemy import Boolean, Column, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Index, Integer, String
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class UserRole(str, enum.Enum):
    GUEST = "guest"
    USER = "user"
    PREMIUM = "premium"
    ADMIN = "admin"


class AuthProvider(str, enum.Enum):
    EMAIL = "email"
    GOOGLE = "google"
    GITHUB = "github"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=True)
    hashed_password = Column(String(255), nullable=True)
    full_name = Column(String(255), nullable=True)
    avatar_url = Column(String(500), nullable=True)

    role = Column(SQLEnum(UserRole), default=UserRole.USER, nullable=False)
    auth_provider = Column(
        SQLEnum(AuthProvider), default=AuthProvider.EMAIL, nullable=False
    )
    provider_id = Column(String(255), nullable=True)

    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    is_superuser = Column(Boolean, default=False, nullable=False)

    language = Column(String(10), default="uz", nullable=False)
    skill_level = Column(String(20), default="beginner", nullable=False)

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    last_login = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    reviews = relationship(
        "Review", back_populates="user", cascade="all, delete-orphan"
    )
    projects = relationship(
        "CodeProject", back_populates="user", cascade="all, delete-orphan"
    )
    chat_sessions = relationship(
        "ChatSession", back_populates="user", cascade="all, delete-orphan"
    )
    usage_limits = relationship(
        "UsageLimit", back_populates="user", cascade="all, delete-orphan", uselist=False
    )
    subscriptions = relationship(
        "Subscription", back_populates="user", cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("ix_users_email_provider", "email", "auth_provider", unique=True),
    )


class UsageLimit(Base):
    __tablename__ = "usage_limits"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )

    daily_reviews = Column(Integer, default=0, nullable=False)
    daily_chat_messages = Column(Integer, default=0, nullable=False)
    monthly_reviews = Column(Integer, default=0, nullable=False)
    monthly_chat_messages = Column(Integer, default=0, nullable=False)

    daily_limit_reviews = Column(Integer, default=10, nullable=False)
    daily_limit_chat = Column(Integer, default=50, nullable=False)
    monthly_limit_reviews = Column(Integer, default=100, nullable=False)
    monthly_limit_chat = Column(Integer, default=500, nullable=False)

    last_reset_daily = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    last_reset_monthly = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user = relationship("User", back_populates="usage_limits")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )

    plan = Column(String(50), nullable=False)  # free, premium, enterprise
    status = Column(
        String(20), default="active", nullable=False
    )  # active, cancelled, expired

    started_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    expires_at = Column(DateTime(timezone=True), nullable=True)
    cancelled_at = Column(DateTime(timezone=True), nullable=True)

    stripe_customer_id = Column(String(255), nullable=True)
    stripe_subscription_id = Column(String(255), nullable=True)

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user = relationship("User", back_populates="subscriptions")
