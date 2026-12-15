from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, func
from sqlalchemy.orm import selectinload
from datetime import datetime
from app.models.review import Review, ReviewIssue, OptimizedCode, ReviewStatus
from app.models.project import CodeProject
from app.schemas.review import ReviewIssueResponse, ComplexityResponse, OptimizedCodeResponse
import structlog

logger = structlog.get_logger()


class ReviewService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_review(
        self,
        user_id: int,
        language: str,
        code: str,
        filename: Optional[str] = None,
        project_id: Optional[int] = None,
        ai_provider: Optional[str] = None,
        ai_model: Optional[str] = None,
        tokens_used: Optional[int] = None
    ) -> Review:
        review = Review(
            user_id=user_id,
            project_id=project_id,
            language=language,
            code=code,
            filename=filename,
            status=ReviewStatus.PENDING,
            ai_provider=ai_provider,
            ai_model=ai_model,
            tokens_used=tokens_used,
        )
        self.db.add(review)
        await self.db.commit()
        await self.db.refresh(review)
        return review

    async def update_review_status(
        self,
        review_id: int,
        status: ReviewStatus,
        summary: Optional[str] = None,
        score: Optional[float] = None,
        issues: Optional[List[Dict[str, Any]]] = None,
        complexity: Optional[Dict[str, Any]] = None,
        optimized_code: Optional[Dict[str, Any]] = None,
        error_message: Optional[str] = None
    ) -> Optional[Review]:
        review = await self.get_review_by_id(review_id)
        if not review:
            return None
        
        review.status = status
        if summary is not None:
            review.summary = summary
        if score is not None:
            review.score = score
        if error_message is not None:
            review.error_message = error_message
        if status == ReviewStatus.COMPLETED:
            review.completed_at = datetime.utcnow()
        
        # Save issues
        if issues is not None:
            for issue_data in issues:
                issue = ReviewIssue(
                    review_id=review.id,
                    type=issue_data["type"],
                    severity=issue_data["severity"],
                    line_start=issue_data.get("line_start"),
                    line_end=issue_data.get("line_end"),
                    column_start=issue_data.get("column_start"),
                    column_end=issue_data.get("column_end"),
                    title=issue_data["title"],
                    explanation=issue_data["explanation"],
                    suggestion=issue_data["suggestion"],
                    code_snippet=issue_data.get("code_snippet"),
                    fixed_code_snippet=issue_data.get("fixed_code_snippet"),
                    benefit=issue_data.get("benefit"),
                    potential_drawback=issue_data.get("potential_drawback"),
                    rule_id=issue_data.get("rule_id"),
                    source=issue_data.get("source", "ai"),
                )
                self.db.add(issue)
        
        # Save complexity
        if complexity is not None:
            review.time_complexity = complexity.get("time_complexity")
            review.space_complexity = complexity.get("space_complexity")
            review.complexity_confidence = complexity.get("confidence")
            review.complexity_details = complexity.get("details")
        
        # Save optimized code
        if optimized_code is not None:
            opt = OptimizedCode(
                review_id=review.id,
                optimized_code=optimized_code["optimized_code"],
                explanation=optimized_code.get("explanation"),
                improvements=optimized_code.get("improvements"),
            )
            self.db.add(opt)
        
        await self.db.commit()
        await self.db.refresh(review)
        return review

    async def get_review_by_id(self, review_id: int) -> Optional[Review]:
        result = await self.db.execute(
            select(Review)
            .options(
                selectinload(Review.issues),
                selectinload(Review.optimized_code)
            )
            .where(Review.id == review_id)
        )
        return result.scalar_one_or_none()

    async def get_user_reviews(
        self,
        user_id: int,
        page: int = 1,
        page_size: int = 20,
        status: Optional[ReviewStatus] = None
    ) -> Dict[str, Any]:
        query = select(Review).where(Review.user_id == user_id)
        
        if status:
            query = query.where(Review.status == status)
        
        query = query.order_by(desc(Review.created_at))
        
        # Count total
        count_query = select(func.count()).select_from(query.subquery())
        total = await self.db.scalar(count_query)
        
        # Paginate
        offset = (page - 1) * page_size
        query = query.offset(offset).limit(page_size)
        
        result = await self.db.execute(query)
        reviews = result.scalars().all()
        
        return {
            "items": reviews,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size
        }

    async def delete_review(self, review_id: int, user_id: int) -> bool:
        review = await self.get_review_by_id(review_id)
        if not review or review.user_id != user_id:
            return False
        
        await self.db.delete(review)
        await self.db.commit()
        return True

    async def get_review_stats(self, user_id: int) -> Dict[str, Any]:
        result = await self.db.execute(
            select(
                func.count(Review.id).label("total"),
                func.avg(Review.score).label("avg_score"),
                func.count(Review.id).filter(Review.status == ReviewStatus.COMPLETED).label("completed"),
                func.count(Review.id).filter(Review.status == ReviewStatus.FAILED).label("failed"),
            ).where(Review.user_id == user_id)
        )
        stats = result.one()
        
        # Language distribution
        lang_result = await self.db.execute(
            select(Review.language, func.count(Review.id))
            .where(Review.user_id == user_id)
            .group_by(Review.language)
        )
        languages = dict(lang_result.all())
        
        return {
            "total_reviews": stats.total or 0,
            "average_score": round(stats.avg_score or 0, 1),
            "completed_reviews": stats.completed or 0,
            "failed_reviews": stats.failed or 0,
            "languages": languages
        }