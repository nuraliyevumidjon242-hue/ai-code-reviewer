from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas.review import ReviewListResponse


class ProjectFileBase(BaseModel):
    filename: str = Field(..., max_length=255)
    path: Optional[str] = Field(None, max_length=500)
    content: str
    language: str


class ProjectFileCreate(ProjectFileBase):
    pass


class ProjectFileUpdate(BaseModel):
    filename: Optional[str] = Field(None, max_length=255)
    path: Optional[str] = Field(None, max_length=500)
    content: Optional[str] = None


class ProjectFileResponse(ProjectFileBase):
    id: int
    project_id: int
    size: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CodeProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    language: str = Field(..., pattern="^(python|javascript|typescript)$")
    is_public: bool = False


class CodeProjectCreate(CodeProjectBase):
    files: List[ProjectFileCreate] = []


class CodeProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    language: Optional[str] = Field(None, pattern="^(python|javascript|typescript)$")
    is_public: Optional[bool] = None


class CodeProjectResponse(CodeProjectBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime
    files: List[ProjectFileResponse] = []
    recent_reviews: List[ReviewListResponse] = []

    class Config:
        from_attributes = True


class ProjectListResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    language: str
    is_public: bool
    file_count: int = 0
    review_count: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
