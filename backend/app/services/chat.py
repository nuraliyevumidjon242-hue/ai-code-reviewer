from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, func
from sqlalchemy.orm import selectinload
from datetime import datetime
from app.models.chat import ChatSession, ChatMessage, ChatRole
from app.models.review import Review
import structlog

logger = structlog.get_logger()


class ChatService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_session(
        self,
        user_id: int,
        title: Optional[str] = None,
        review_id: Optional[int] = None,
        language: str = "uz",
        skill_level: str = "beginner",
        context: Optional[Dict[str, Any]] = None
    ) -> ChatSession:
        session = ChatSession(
            user_id=user_id,
            review_id=review_id,
            title=title or "Yangi suhbat",
            language=language,
            skill_level=skill_level,
            context=context,
        )
        self.db.add(session)
        await self.db.commit()
        await self.db.refresh(session)
        return session

    async def get_session_by_id(self, session_id: int, user_id: int) -> Optional[ChatSession]:
        result = await self.db.execute(
            select(ChatSession)
            .options(selectinload(ChatSession.messages))
            .where(ChatSession.id == session_id, ChatSession.user_id == user_id)
        )
        return result.scalar_one_or_none()

    async def get_user_sessions(
        self,
        user_id: int,
        page: int = 1,
        page_size: int = 20
    ) -> Dict[str, Any]:
        query = select(ChatSession).where(ChatSession.user_id == user_id)
        query = query.order_by(desc(ChatSession.updated_at))
        
        count_query = select(func.count()).select_from(query.subquery())
        total = await self.db.scalar(count_query)
        
        offset = (page - 1) * page_size
        query = query.offset(offset).limit(page_size)
        
        result = await self.db.execute(query)
        sessions = result.scalars().all()
        
        return {
            "items": sessions,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size
        }

    async def add_message(
        self,
        session_id: int,
        user_id: int,
        role: ChatRole,
        content: str,
        response_metadata: Optional[Dict[str, Any]] = None,
        tokens_used: Optional[int] = None,
        model_used: Optional[str] = None
    ) -> Optional[ChatMessage]:
        session = await self.get_session_by_id(session_id, user_id)
        if not session:
            return None
        
        message = ChatMessage(
            session_id=session.id,
            role=role,
            content=content,
            response_metadata=response_metadata,
            tokens_used=tokens_used,
            model_used=model_used,
        )
        self.db.add(message)
        session.updated_at = datetime.utcnow()
        await self.db.commit()
        await self.db.refresh(message)
        return message

    async def get_session_messages(
        self,
        session_id: int,
        user_id: int,
        limit: int = 50
    ) -> List[ChatMessage]:
        session = await self.get_session_by_id(session_id, user_id)
        if not session:
            return []
        
        # Messages are already loaded via selectinload, but we need to limit
        messages = session.messages[-limit:] if session.messages else []
        return messages

    async def update_session(
        self,
        session_id: int,
        user_id: int,
        title: Optional[str] = None,
        language: Optional[str] = None,
        skill_level: Optional[str] = None
    ) -> Optional[ChatSession]:
        session = await self.get_session_by_id(session_id, user_id)
        if not session:
            return None
        
        if title is not None:
            session.title = title
        if language is not None:
            session.language = language
        if skill_level is not None:
            session.skill_level = skill_level
        
        session.updated_at = datetime.utcnow()
        await self.db.commit()
        await self.db.refresh(session)
        return session

    async def delete_session(self, session_id: int, user_id: int) -> bool:
        session = await self.get_session_by_id(session_id, user_id)
        if not session:
            return False
        
        await self.db.delete(session)
        await self.db.commit()
        return True

    async def get_or_create_session_for_review(
        self,
        user_id: int,
        review_id: int,
        language: str = "uz",
        skill_level: str = "beginner"
    ) -> ChatSession:
        # Check if session exists for this review
        result = await self.db.execute(
            select(ChatSession)
            .where(ChatSession.user_id == user_id, ChatSession.review_id == review_id)
        )
        session = result.scalar_one_or_none()
        
        if session:
            return session
        
        # Get review for context
        review_result = await self.db.execute(
            select(Review).where(Review.id == review_id)
        )
        review = review_result.scalar_one_or_none()
        
        context = {}
        if review:
            context = {
                "code": review.code,
                "language": review.language,
                "review_summary": review.summary,
                "issues_count": len(review.issues) if review.issues else 0,
            }
        
        return await self.create_session(
            user_id=user_id,
            review_id=review_id,
            language=language,
            skill_level=skill_level,
            context=context,
            title=f"Tahlil: {review.filename or 'Kod'}" if review else "Kod tahlili"
        )