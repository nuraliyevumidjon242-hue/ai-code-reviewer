from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from app.models.chat import ChatRole


class ChatSessionCreate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    review_id: Optional[int] = None
    language: str = Field(default="uz", pattern="^(uz|en)$")
    skill_level: str = Field(
        default="beginner", pattern="^(beginner|intermediate|advanced)$"
    )
    context: Optional[Dict[str, Any]] = None


class ChatSessionUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    language: Optional[str] = Field(None, pattern="^(uz|en)$")
    skill_level: Optional[str] = Field(
        None, pattern="^(beginner|intermediate|advanced)$"
    )


class ChatSessionResponse(BaseModel):
    id: int
    title: Optional[str] = None
    language: str
    skill_level: str
    review_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    message_count: int = 0

    class Config:
        from_attributes = True


class ChatMessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)
    role: ChatRole = ChatRole.USER


class ChatMessageResponse(BaseModel):
    id: int
    role: ChatRole
    content: str
    metadata: Optional[Dict[str, Any]] = None
    tokens_used: Optional[int] = None
    model_used: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=10000)
    session_id: Optional[int] = None
    review_id: Optional[int] = None
    language: str = Field(default="uz", pattern="^(uz|en)$")
    skill_level: str = Field(
        default="beginner", pattern="^(beginner|intermediate|advanced)$"
    )
    context: Optional[Dict[str, Any]] = None


class ChatResponse(BaseModel):
    message: ChatMessageResponse
    session: ChatSessionResponse
    suggested_questions: Optional[List[str]] = None
    exercises: Optional[List[Dict[str, Any]]] = None


class ChatHistoryResponse(BaseModel):
    sessions: List[ChatSessionResponse]
    total: int
