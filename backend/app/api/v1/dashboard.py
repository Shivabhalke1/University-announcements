from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.announcement import (
    AnnouncementResponse,
    DashboardStatisticsResponse,
    UpcomingDeadlineItem,
)
from app.services import announcement_service

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard"])


@router.get("/statistics", response_model=DashboardStatisticsResponse)
def get_dashboard_statistics(db: Session = Depends(get_db)) -> DashboardStatisticsResponse:
    """Return real-time aggregate statistics for the student dashboard."""
    return announcement_service.get_dashboard_statistics(db)


@router.get("/recent", response_model=list[AnnouncementResponse])
def get_recent_announcements(
    limit: int = Query(default=5, ge=1, le=25),
    db: Session = Depends(get_db),
) -> list[AnnouncementResponse]:
    """Return the most recently processed announcements."""
    records = announcement_service.get_recent_announcements(db, limit=limit)
    return [AnnouncementResponse.model_validate(r) for r in records]


@router.get("/upcoming-deadlines", response_model=list[UpcomingDeadlineItem])
def get_upcoming_deadlines(
    limit: int = Query(default=8, ge=1, le=50),
    db: Session = Depends(get_db),
) -> list[UpcomingDeadlineItem]:
    """Return extracted upcoming deadlines and important dates."""
    return announcement_service.get_upcoming_deadlines(db, limit=limit)
