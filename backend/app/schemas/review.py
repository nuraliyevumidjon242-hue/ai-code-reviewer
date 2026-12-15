from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from app.models.review import IssueSeverity, IssueType, ReviewStatus


class CodeReviewRequest(BaseModel):
    code: str = Field(..., min_length=1, max_length=50000)
    language: str = Field(..., pattern="^(python|javascript|typescript)$")
    filename: Optional[str] = Field(None, max_length=255)
    project_id: Optional[int] = None
    skill_level: str = Field(
        default="beginner", pattern="^(beginner|intermediate|advanced)$"
    )


class ReviewIssueResponse(BaseModel):
    id: int
    type: IssueType
    severity: IssueSeverity
    line_start: Optional[int] = None
    line_end: Optional[int] = None
    column_start: Optional[int] = None
    column_end: Optional[int] = None
    title: str
    explanation: str
    suggestion: str
    code_snippet: Optional[str] = None
    fixed_code_snippet: Optional[str] = None
    benefit: Optional[str] = None
    potential_drawback: Optional[str] = None
    rule_id: Optional[str] = None
    source: Optional[str] = None

    class Config:
        from_attributes = True


class ComplexityResponse(BaseModel):
    time_complexity: Optional[str] = None
    space_complexity: Optional[str] = None
    confidence: Optional[str] = None  # high, medium, low
    details: Optional[Dict[str, Any]] = None
    best_case: Optional[str] = None
    average_case: Optional[str] = None
    worst_case: Optional[str] = None


class OptimizedCodeResponse(BaseModel):
    optimized_code: str
    explanation: Optional[str] = None
    improvements: Optional[List[Dict[str, Any]]] = None

    class Config:
        from_attributes = True


class CodeReviewResponse(BaseModel):
    id: int
    language: str
    status: ReviewStatus
    summary: Optional[str] = None
    score: Optional[float] = None
    issues: List[ReviewIssueResponse] = []
    complexity: Optional[ComplexityResponse] = None
    optimized_code: Optional[OptimizedCodeResponse] = None
    ai_provider: Optional[str] = None
    ai_model: Optional[str] = None
    tokens_used: Optional[int] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ReviewListResponse(BaseModel):
    id: int
    language: str
    filename: Optional[str] = None
    status: ReviewStatus
    summary: Optional[str] = None
    score: Optional[float] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ExplainCodeRequest(BaseModel):
    code: str = Field(..., min_length=1, max_length=50000)
    language: str = Field(..., pattern="^(python|javascript|typescript)$")
    skill_level: str = Field(
        default="beginner", pattern="^(beginner|intermediate|advanced)$"
    )
    focus: Optional[str] = None  # specific aspect to explain


class ExplainCodeResponse(BaseModel):
    explanation: str
    line_by_line: Optional[List[Dict[str, Any]]] = None
    key_concepts: Optional[List[str]] = None
    suggested_exercises: Optional[List[str]] = None


class OptimizeCodeRequest(BaseModel):
    code: str = Field(..., min_length=1, max_length=50000)
    language: str = Field(..., pattern="^(python|javascript|typescript)$")
    focus: Optional[str] = None  # performance, readability, security, etc.


class OptimizeCodeResponse(BaseModel):
    optimized_code: str
    explanation: str
    improvements: List[Dict[str, Any]]
    original_issues: List[ReviewIssueResponse] = []


class ComplexityAnalysisRequest(BaseModel):
    code: str = Field(..., min_length=1, max_length=50000)
    language: str = Field(..., pattern="^(python|javascript|typescript)$")


class ComplexityAnalysisResponse(BaseModel):
    time_complexity: str
    space_complexity: str
    confidence: str
    best_case: Optional[str] = None
    average_case: Optional[str] = None
    worst_case: Optional[str] = None
    details: Dict[str, Any]
    limitations: List[str] = []
