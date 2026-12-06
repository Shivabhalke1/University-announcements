import hashlib
from datetime import date, datetime, timedelta, timezone
from uuid import UUID
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import _decode_token, get_current_user
from app.models.announcement import AISummary, Announcement
from app.models.community import CommunityMembership, User

router = APIRouter(prefix="/api/v1/calendar", tags=["Calendar"])


class GoogleSyncRequest(BaseModel):
    announcement_id: UUID | None = None


def _collect_upcoming_events(
    db: Session,
    user: User | None = None,
    announcement_id: UUID | None = None,
) -> list[dict]:
    """Collect non-circular extracted dates with unambiguous iso_date."""
    community_ids: list[UUID] = []
    if user is not None:
        rows = db.execute(
            select(CommunityMembership.community_id).where(
                CommunityMembership.user_id == user.id,
                CommunityMembership.status == "approved",
            )
        ).scalars().all()
        community_ids = list(rows)

    stmt = (
        select(Announcement)
        .options(joinedload(Announcement.ai_summary))
        .join(AISummary, AISummary.announcement_id == Announcement.id)
        .where(Announcement.is_published.is_(True))
    )
    if announcement_id is not None:
        stmt = stmt.where(Announcement.id == announcement_id)
    elif community_ids:
        stmt = stmt.where(
            (Announcement.community_id.is_(None)) | (Announcement.community_id.in_(community_ids))
        )
    else:
        stmt = stmt.where(Announcement.community_id.is_(None))

    announcements = (
        db.execute(stmt.order_by(Announcement.created_at.desc()).limit(100))
        .unique()
        .scalars()
        .all()
    )
    today_iso = date.today().isoformat()
    events: list[dict] = []

    for ann in announcements:
        if not ann.ai_summary or not ann.ai_summary.extracted_dates:
            continue
        for idx, item in enumerate(ann.ai_summary.extracted_dates):
            iso_val = item.get("iso_date")
            date_type = item.get("date_type", "other")
            if not iso_val or date_type == "circular_date" or iso_val < today_iso:
                continue
            raw_key = f"{ann.id}-{iso_val}-{idx}-{item.get('label', '')}"
            event_id = "noir" + hashlib.sha1(raw_key.encode("utf-8")).hexdigest()[:24]
            events.append(
                {
                    "id": event_id,
                    "uid": f"{ann.id}-{iso_val}-{idx}@noir-m50",
                    "summary": f"{ann.title} — {item.get('label', 'Deadline')}",
                    "iso_date": iso_val,
                    "description": ann.ai_summary.short_summary,
                    "location": ann.ai_summary.venue or "",
                }
            )
    return events


@router.get("/feed.ics")
def calendar_ics_feed(
    token: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> Response:
    """Live subscribable .ics calendar feed."""
    user: User | None = None
    if token:
        try:
            payload = _decode_token(token)
            user = db.execute(select(User).where(User.id == UUID(payload["sub"]))).scalar_one_or_none()
        except Exception:
            user = None

    events = _collect_upcoming_events(db, user=user)
    dtstamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")

    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//NOIR//University Announcement Summarizer//EN",
        "X-WR-CALNAME:NOIR University Deadlines",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
    ]
    for ev in events:
        date_compact = ev["iso_date"].replace("-", "")
        summary = ev["summary"].replace("\r", " ").replace("\n", " ").replace(",", "\\,").replace(";", "\\;")
        desc = ev["description"].replace("\r", " ").replace("\n", " ").replace(",", "\\,").replace(";", "\\;")
        loc = ev["location"].replace("\r", " ").replace("\n", " ").replace(",", "\\,").replace(";", "\\;")
        lines.extend(
            [
                "BEGIN:VEVENT",
                f"UID:{ev['uid']}",
                f"DTSTAMP:{dtstamp}",
                f"DTSTART;VALUE=DATE:{date_compact}",
                f"SUMMARY:{summary}",
                f"DESCRIPTION:{desc}",
                f"LOCATION:{loc}" if loc else "",
                "END:VEVENT",
            ]
        )
    lines.append("END:VCALENDAR")
    ics_body = "\r\n".join(line for line in lines if line) + "\r\n"

    return Response(
        content=ics_body,
        media_type="text/calendar; charset=utf-8",
        headers={"Content-Disposition": 'inline; filename="noir-deadlines.ics"'},
    )


def _refresh_google_token(user: User, db: Session) -> str:
    settings = get_settings()
    if not user.google_refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google session expired. Please sign in with Google again.",
        )
    with httpx.Client(timeout=20.0) as client:
        resp = client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "refresh_token": user.google_refresh_token,
                "grant_type": "refresh_token",
            },
        )
    if resp.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not refresh Google token. Please sign in with Google again.",
        )
    data = resp.json()
    user.google_access_token = data["access_token"]
    db.commit()
    return user.google_access_token


def push_events_to_google_calendar(
    user: User,
    db: Session,
    announcement_id: UUID | None = None,
) -> int:
    """Push upcoming deadlines to a user's Google Calendar (deduplicated by deterministic event id)."""
    if not user.google_access_token:
        return 0

    events = _collect_upcoming_events(db, user=user, announcement_id=announcement_id)
    if not events:
        return 0

    token = user.google_access_token
    synced_count = 0

    with httpx.Client(timeout=20.0) as client:
        for ev in events[:20]:
            end_date = (date.fromisoformat(ev["iso_date"]) + timedelta(days=1)).isoformat()
            payload = {
                "id": ev["id"],
                "summary": ev["summary"][:250],
                "description": ev["description"],
                "location": ev["location"] or "REVA University",
                "start": {"date": ev["iso_date"]},
                "end": {"date": end_date},
            }
            resp = client.post(
                "https://www.googleapis.com/calendar/v3/calendars/primary/events",
                headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                json=payload,
            )
            if resp.status_code == 401:
                token = _refresh_google_token(user, db)
                resp = client.post(
                    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
                    headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                    json=payload,
                )
            if resp.status_code < 400 or resp.status_code == 409:
                # 409 means this deterministic event ID is already in Google Calendar
                synced_count += 1
            elif resp.status_code == 403:
                raise HTTPException(
                    status_code=403,
                    detail="Google Calendar permission denied. Re-sign in and allow Calendar access.",
                )

    return synced_count


def auto_sync_announcement_for_google_users(db: Session, announcement: Announcement) -> None:
    """Best-effort automatic Google Calendar sync when a published announcement is summarized."""
    if not announcement.is_published:
        return
    users = db.execute(
        select(User).where(User.google_access_token.is_not(None))
    ).scalars().all()
    for user in users:
        if announcement.community_id is not None:
            is_member = db.execute(
                select(CommunityMembership.id).where(
                    CommunityMembership.community_id == announcement.community_id,
                    CommunityMembership.user_id == user.id,
                    CommunityMembership.status == "approved",
                )
            ).scalar_one_or_none()
            if not is_member:
                continue
        try:
            push_events_to_google_calendar(user, db, announcement_id=announcement.id)
        except Exception:
            # Never block announcement publishing if a user's Google token expired
            continue


@router.post("/google/sync")
def sync_deadlines_to_google_calendar(
    payload: GoogleSyncRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Push upcoming deadlines directly to the signed-in user's Google Calendar."""
    if not current_user.google_access_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please sign in with Google first to sync deadlines to Google Calendar.",
        )

    ann_id = payload.announcement_id if payload else None
    synced_count = push_events_to_google_calendar(current_user, db, announcement_id=ann_id)
    if synced_count == 0:
        return {"synced": 0, "message": "No upcoming deadlines with exact dates to sync."}
    return {
        "synced": synced_count,
        "message": f"Synced {synced_count} deadline(s) to your Google Calendar.",
    }
