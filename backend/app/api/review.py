from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from app.api.deps import (
    get_current_user, get_current_user_optional, 
    get_review_service, get_code_review_service, get_auth_service
)
from app.schemas.review import (
    CodeReviewRequest, CodeReviewResponse, ReviewListResponse,
    ExplainCodeRequest, ExplainCodeResponse,
    OptimizeCodeRequest, OptimizeCodeResponse,
    ComplexityAnalysisRequest, ComplexityAnalysisResponse
)
from app.services.review import ReviewService
from app.services.code_review import CodeReviewService
from app.services.auth import AuthService
from app.models.user import User
from app.models.review import ReviewStatus
import structlog

logger = structlog.get_logger()

router = APIRouter(prefix="/review", tags=["Code Review"])


@router.post("/analyze", response_model=CodeReviewResponse)
async def analyze_code(
    request: CodeReviewRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    review_service: ReviewService = Depends(get_review_service),
    code_review_service: CodeReviewService = Depends(get_code_review_service),
    auth_service: AuthService = Depends(get_auth_service)
):
    # Check usage limits
    allowed, limit_info = await auth_service.check_usage_limit(current_user.id, "review")
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Daily review limit reached. Limit: {limit_info['limit']}"
        )
    
    # Create review record
    review = await review_service.create_review(
        user_id=current_user.id,
        language=request.language,
        code=request.code,
        filename=request.filename,
        project_id=request.project_id,
    )
    
    # Process review in background
    background_tasks.add_task(
        process_review_task,
        review_id=review.id,
        code=request.code,
        language=request.language,
        skill_level=request.skill_level,
        code_review_service=code_review_service,
        review_service=review_service,
        auth_service=auth_service,
        user_id=current_user.id
    )
    
    return CodeReviewResponse.model_validate(review)


async def process_review_task(
    review_id: int,
    code: str,
    language: str,
    skill_level: str,
    code_review_service: CodeReviewService,
    review_service: ReviewService,
    auth_service: AuthService,
    user_id: int
):
    """Background task to process code review"""
    from app.core.database import AsyncSessionLocal
    
    async with AsyncSessionLocal() as db:
        try:
            # Create new service instances with the new session
            from app.services.review import ReviewService as ReviewServiceClass
            from app.services.auth import AuthService as AuthServiceClass
            
            review_svc = ReviewServiceClass(db)
            auth_svc = AuthServiceClass(db)
            
            # Perform review
            result = await code_review_service.review_code(
                code=code,
                language=language,
                skill_level=skill_level
            )
            
            # Update review with results
            await review_svc.update_review_status(
                review_id=review_id,
                status=ReviewStatus.COMPLETED,
                summary=result["summary"],
                score=result["score"],
                issues=result["issues"],
                complexity=result["complexity"],
            )
            
            # Increment usage
            await auth_svc.increment_usage(user_id, "review")
            
        except Exception as e:
            logger.error("review_processing_failed", review_id=review_id, error=str(e))
            await review_svc.update_review_status(
                review_id=review_id,
                status=ReviewStatus.FAILED,
                error_message=str(e)
            )


@router.get("/{review_id}", response_model=CodeReviewResponse)
async def get_review(
    review_id: int,
    current_user: User = Depends(get_current_user),
    review_service: ReviewService = Depends(get_review_service)
):
    review = await review_service.get_review_by_id(review_id)
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    
    if review.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    
    return CodeReviewResponse.model_validate(review)


@router.get("/", response_model=dict)
async def list_reviews(
    page: int = 1,
    page_size: int = 20,
    status: ReviewStatus = None,
    current_user: User = Depends(get_current_user),
    review_service: ReviewService = Depends(get_review_service)
):
    result = await review_service.get_user_reviews(
        user_id=current_user.id,
        page=page,
        page_size=page_size,
        status=status
    )
    return {
        "items": [ReviewListResponse.model_validate(r) for r in result["items"]],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"],
        "total_pages": result["total_pages"]
    }


@router.delete("/{review_id}")
async def delete_review(
    review_id: int,
    current_user: User = Depends(get_current_user),
    review_service: ReviewService = Depends(get_review_service)
):
    success = await review_service.delete_review(review_id, current_user.id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    return {"message": "Review deleted"}


@router.get("/stats/summary")
async def get_review_stats(
    current_user: User = Depends(get_current_user),
    review_service: ReviewService = Depends(get_review_service)
):
    return await review_service.get_review_stats(current_user.id)


@router.post("/explain", response_model=ExplainCodeResponse)
async def explain_code(
    request: ExplainCodeRequest,
    current_user: User = Depends(get_current_user),
    tutor_service = Depends(lambda: __import__('app.services.tutor', fromlist=['AITutorService']).AITutorService()),
    auth_service: AuthService = Depends(get_auth_service)
):
    allowed, _ = await auth_service.check_usage_limit(current_user.id, "chat")
    if not allowed:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Chat limit reached")
    
    result = await tutor_service.explain_code(
        code=request.code,
        language=request.language,
        skill_level=request.skill_level,
        focus=request.focus
    )
    await auth_service.increment_usage(current_user.id, "chat")
    return ExplainCodeResponse(**result)


@router.post("/optimize", response_model=OptimizeCodeResponse)
async def optimize_code(
    request: OptimizeCodeRequest,
    current_user: User = Depends(get_current_user),
    tutor_service = Depends(lambda: __import__('app.services.tutor', fromlist=['AITutorService']).AITutorService()),
    auth_service: AuthService = Depends(get_auth_service)
):
    allowed, _ = await auth_service.check_usage_limit(current_user.id, "chat")
    if not allowed:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Chat limit reached")
    
    result = await tutor_service.optimize_code(
        code=request.code,
        language=request.language,
        focus=request.focus
    )
    await auth_service.increment_usage(current_user.id, "chat")
    return OptimizeCodeResponse(**result)


@router.post("/complexity", response_model=ComplexityAnalysisResponse)
async def analyze_complexity(
    request: ComplexityAnalysisRequest,
    current_user: User = Depends(get_current_user),
    code_review_service: CodeReviewService = Depends(get_code_review_service)
):
    complexity = await code_review_service._analyze_complexity(request.code, request.language)
    return ComplexityAnalysisResponse(**complexity)