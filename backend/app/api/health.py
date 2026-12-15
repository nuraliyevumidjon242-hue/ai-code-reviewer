import redis.asyncio as redis
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.schemas.common import HealthCheckResponse

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("/", response_model=HealthCheckResponse)
async def health_check(db: AsyncSession = Depends(get_db)):
    # Check database
    db_status = "healthy"
    try:
        await db.execute(text("SELECT 1"))
    except Exception:
        db_status = "unhealthy"

    # Check Redis
    redis_status = "healthy"
    try:
        redis_client = redis.from_url(settings.REDIS_URL)
        await redis_client.ping()
        await redis_client.close()
    except Exception:
        redis_status = "unhealthy"

    # Check AI provider
    ai_status = (
        "configured"
        if settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your-gemini-api-key"
        else "not_configured"
    )

    overall_status = (
        "healthy"
        if all(
            [
                db_status == "healthy",
                redis_status == "healthy",
                ai_status == "configured",
            ]
        )
        else "degraded"
    )

    return HealthCheckResponse(
        status=overall_status,
        version=settings.APP_VERSION,
        database=db_status,
        redis=redis_status,
        ai_provider=ai_status,
    )


@router.get("/ready")
async def readiness_check():
    return {"status": "ready"}


@router.get("/live")
async def liveness_check():
    return {"status": "alive"}
