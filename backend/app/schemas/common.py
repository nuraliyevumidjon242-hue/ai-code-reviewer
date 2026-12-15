from pydantic import BaseModel
from typing import Optional, List, Any, Generic, TypeVar
from datetime import datetime


T = TypeVar("T")


class ErrorResponse(BaseModel):
    detail: str
    error_code: Optional[str] = None
    errors: Optional[List[dict]] = None


class SuccessResponse(BaseModel):
    message: str
    data: Optional[Any] = None


class PaginatedResponse(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    page_size: int
    total_pages: int


class LanguageInfo(BaseModel):
    id: str
    name: str
    extensions: List[str]
    mime_types: List[str]


class HealthCheckResponse(BaseModel):
    status: str
    version: str
    database: str
    redis: str
    ai_provider: str