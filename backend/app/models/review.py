import enum

from sqlalchemy import JSON, Column, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class ReviewStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class IssueSeverity(str, enum.Enum):
    INFO = "info"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class IssueType(str, enum.Enum):
    SYNTAX = "syntax"
    LOGICAL = "logical"
    PERFORMANCE = "performance"
    SECURITY = "security"
    STYLE = "style"
    BEST_PRACTICE = "best_practice"
    COMPLEXITY = "complexity"


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    project_id = Column(
        Integer, ForeignKey("code_projects.id", ondelete="SET NULL"), nullable=True
    )

    language = Column(String(50), nullable=False)
    code = Column(Text, nullable=False)
    filename = Column(String(255), nullable=True)

    status = Column(SQLEnum(ReviewStatus), default=ReviewStatus.PENDING, nullable=False)
    summary = Column(Text, nullable=True)
    score = Column(Float, nullable=True)  # 0-100

    # Big O Complexity
    time_complexity = Column(String(50), nullable=True)
    space_complexity = Column(String(50), nullable=True)
    complexity_confidence = Column(String(20), nullable=True)  # high, medium, low
    complexity_details = Column(JSON, nullable=True)

    # AI Provider used
    ai_provider = Column(String(50), nullable=True)
    ai_model = Column(String(100), nullable=True)
    tokens_used = Column(Integer, nullable=True)

    error_message = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    completed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", back_populates="reviews")
    project = relationship("CodeProject", back_populates="reviews")
    issues = relationship(
        "ReviewIssue", back_populates="review", cascade="all, delete-orphan"
    )
    optimized_code = relationship(
        "OptimizedCode",
        back_populates="review",
        cascade="all, delete-orphan",
        uselist=False,
    )

    __table_args__ = (
        Index("ix_reviews_user_created", "user_id", "created_at"),
        Index("ix_reviews_status", "status"),
    )


class ReviewIssue(Base):
    __tablename__ = "review_issues"

    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(
        Integer, ForeignKey("reviews.id", ondelete="CASCADE"), nullable=False
    )

    type = Column(SQLEnum(IssueType), nullable=False)
    severity = Column(SQLEnum(IssueSeverity), nullable=False)

    line_start = Column(Integer, nullable=True)
    line_end = Column(Integer, nullable=True)
    column_start = Column(Integer, nullable=True)
    column_end = Column(Integer, nullable=True)

    title = Column(String(255), nullable=False)
    explanation = Column(Text, nullable=False)
    suggestion = Column(Text, nullable=False)
    code_snippet = Column(Text, nullable=True)
    fixed_code_snippet = Column(Text, nullable=True)

    benefit = Column(Text, nullable=True)
    potential_drawback = Column(Text, nullable=True)

    rule_id = Column(String(100), nullable=True)  # e.g., "pylint:W0612"
    source = Column(String(50), nullable=True)  # "static", "ai"

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    review = relationship("Review", back_populates="issues")


class OptimizedCode(Base):
    __tablename__ = "optimized_code"

    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(
        Integer,
        ForeignKey("reviews.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    optimized_code = Column(Text, nullable=False)
    explanation = Column(Text, nullable=True)
    improvements = Column(JSON, nullable=True)  # List of improvements made

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    review = relationship("Review", back_populates="optimized_code")
