from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.database import get_db

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict:
    """Return service health, configuration readiness, and database connectivity status."""
    settings = get_settings()
    db_status = "connected"
    db_error = None
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        db_status = "unavailable"
        db_error = str(exc.__class__.__name__)

    return {
        "status": "ok" if db_status == "connected" else "degraded",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
        "database": db_status,
        "database_error": db_error,
        "llm_provider": settings.llm_provider,
        "llm_configured": settings.has_any_llm_key,
        "gemini_configured": bool(settings.gemini_api_key or (settings.llm_provider == "gemini" and settings.llm_api_key)),
        "openai_configured": bool(settings.openai_api_key or (settings.llm_provider == "openai" and settings.llm_api_key)),
    }
