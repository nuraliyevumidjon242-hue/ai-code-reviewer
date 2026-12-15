from typing import List

import structlog
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_auth_service, get_chat_service, get_current_user
from app.models.user import User
from app.schemas.chat import (
    ChatHistoryResponse,
    ChatMessageCreate,
    ChatMessageResponse,
    ChatRequest,
    ChatResponse,
    ChatSessionCreate,
    ChatSessionResponse,
    ChatSessionUpdate,
)
from app.services.auth import AuthService
from app.services.chat import ChatService
from app.services.tutor import AITutorService

logger = structlog.get_logger()

router = APIRouter(prefix="/chat", tags=["AI Tutor Chat"])


@router.post(
    "/sessions", response_model=ChatSessionResponse, status_code=status.HTTP_201_CREATED
)
async def create_session(
    session_data: ChatSessionCreate,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service),
):
    session = await chat_service.create_session(
        user_id=current_user.id,
        title=session_data.title,
        review_id=session_data.review_id,
        language=session_data.language,
        skill_level=session_data.skill_level,
        context=session_data.context,
    )
    return ChatSessionResponse.model_validate(session)


@router.get("/sessions", response_model=ChatHistoryResponse)
async def list_sessions(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service),
):
    result = await chat_service.get_user_sessions(
        user_id=current_user.id, page=page, page_size=page_size
    )
    return ChatHistoryResponse(
        sessions=[ChatSessionResponse.model_validate(s) for s in result["items"]],
        total=result["total"],
    )


@router.get("/sessions/{session_id}", response_model=ChatSessionResponse)
async def get_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service),
):
    session = await chat_service.get_session_by_id(session_id, current_user.id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
    return ChatSessionResponse.model_validate(session)


@router.patch("/sessions/{session_id}", response_model=ChatSessionResponse)
async def update_session(
    session_id: int,
    session_data: ChatSessionUpdate,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service),
):
    session = await chat_service.update_session(
        session_id=session_id,
        user_id=current_user.id,
        title=session_data.title,
        language=session_data.language,
        skill_level=session_data.skill_level,
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
    return ChatSessionResponse.model_validate(session)


@router.delete("/sessions/{session_id}")
async def delete_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service),
):
    success = await chat_service.delete_session(session_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
    return {"message": "Session deleted"}


@router.post("/sessions/{session_id}/messages", response_model=ChatMessageResponse)
async def add_message(
    session_id: int,
    message_data: ChatMessageCreate,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service),
):
    message = await chat_service.add_message(
        session_id=session_id,
        user_id=current_user.id,
        role=message_data.role,
        content=message_data.content,
    )
    if not message:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
    return ChatMessageResponse.model_validate(message)


@router.get("/sessions/{session_id}/messages", response_model=List[ChatMessageResponse])
async def get_messages(
    session_id: int,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service),
):
    messages = await chat_service.get_session_messages(
        session_id, current_user.id, limit
    )
    return [ChatMessageResponse.model_validate(m) for m in messages]


@router.post("/message", response_model=ChatResponse)
async def send_message(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    chat_service: ChatService = Depends(get_chat_service),
    tutor_service: AITutorService = Depends(
        lambda: __import__(
            "app.services.tutor", fromlist=["AITutorService"]
        ).AITutorService()
    ),
    auth_service: AuthService = Depends(get_auth_service),
):
    # Check usage limits
    allowed, limit_info = await auth_service.check_usage_limit(current_user.id, "chat")
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Daily chat limit reached. Limit: {limit_info['limit']}",
        )

    # Get or create session
    if request.session_id:
        session = await chat_service.get_session_by_id(
            request.session_id, current_user.id
        )
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
            )
    elif request.review_id:
        session = await chat_service.get_or_create_session_for_review(
            user_id=current_user.id,
            review_id=request.review_id,
            language=request.language,
            skill_level=request.skill_level,
        )
    else:
        # Create new session
        session = await chat_service.create_session(
            user_id=current_user.id,
            language=request.language,
            skill_level=request.skill_level,
            context=request.context,
        )

    # Save user message
    await chat_service.add_message(
        session_id=session.id,
        user_id=current_user.id,
        role="user",
        content=request.message,
    )

    # Get conversation history
    history = await chat_service.get_session_messages(
        session.id, current_user.id, limit=20
    )
    history_dicts = [{"role": m.role.value, "content": m.content} for m in history]

    # Get AI tutor response
    tutor_response = await tutor_service.chat(
        message=request.message,
        session_history=history_dicts,
        language=request.language,
        skill_level=request.skill_level,
        context=request.context,
    )

    # Save assistant message
    assistant_message = await chat_service.add_message(
        session_id=session.id,
        user_id=current_user.id,
        role="assistant",
        content=tutor_response.message,
        response_metadata=tutor_response.metadata,
        model_used="gemini-1.5-pro",
    )

    # Increment usage
    await auth_service.increment_usage(current_user.id, "chat")

    return ChatResponse(
        message=ChatMessageResponse.model_validate(assistant_message),
        session=ChatSessionResponse.model_validate(session),
        suggested_questions=tutor_response.suggested_questions,
        exercises=tutor_response.exercises,
    )
