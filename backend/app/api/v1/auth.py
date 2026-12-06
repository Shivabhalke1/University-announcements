import secrets
from typing import Literal
from urllib.parse import urlencode
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.community import User
from app.schemas.community import (
    AuthTokenResponse,
    UserLoginRequest,
    UserProfileUpdateRequest,
    UserRegisterRequest,
    UserResponse,
)

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])

GOOGLE_SCOPES = "openid email profile https://www.googleapis.com/auth/calendar.events"


@router.post("/register", response_model=AuthTokenResponse, status_code=status.HTTP_201_CREATED)
def register_user(payload: UserRegisterRequest, db: Session = Depends(get_db)) -> AuthTokenResponse:
    """Register a student or community_admin account and issue a JWT token."""
    normalized_email = payload.email.strip().lower()
    existing = db.execute(select(User).where(User.email == normalized_email)).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        name=payload.name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        srn=payload.srn.strip().upper() if payload.srn else None,
        class_section=payload.class_section.strip() if payload.class_section else None,
        semester=payload.semester.strip() if payload.semester else None,
        department=payload.department.strip() if payload.department else None,
        outlook_email=payload.outlook_email.strip().lower() if payload.outlook_email else None,
        phone=payload.phone.strip() if payload.phone else None,
        profile_completed=bool(payload.srn or payload.class_section or payload.outlook_email),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role)
    return AuthTokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=AuthTokenResponse)
def login_user(payload: UserLoginRequest, db: Session = Depends(get_db)) -> AuthTokenResponse:
    """Authenticate with email and password and issue a JWT token."""
    normalized_email = payload.email.strip().lower()
    user = db.execute(select(User).where(User.email == normalized_email)).scalar_one_or_none()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user.id, user.role)
    return AuthTokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    """Return the currently authenticated user's profile."""
    return UserResponse.model_validate(current_user)


class RoleUpdateRequest(BaseModel):
    role: Literal["student", "community_admin"]


@router.patch("/me/role", response_model=AuthTokenResponse)
def update_my_role(
    payload: RoleUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Allow a newly onboarded user to select student or community_admin role."""
    current_user.role = payload.role
    db.commit()
    db.refresh(current_user)
    token = create_access_token(current_user.id, current_user.role)
    return AuthTokenResponse(access_token=token, user=UserResponse.model_validate(current_user))


@router.patch("/me/profile", response_model=AuthTokenResponse)
def update_my_profile(
    payload: UserProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Update the authenticated user's academic profile and optional role."""
    if payload.name is not None:
        current_user.name = payload.name.strip()
    if payload.role is not None:
        current_user.role = payload.role
    if payload.srn is not None:
        current_user.srn = payload.srn.strip().upper() or None
    if payload.class_section is not None:
        current_user.class_section = payload.class_section.strip() or None
    if payload.semester is not None:
        current_user.semester = payload.semester.strip() or None
    if payload.department is not None:
        current_user.department = payload.department.strip() or None
    if payload.outlook_email is not None:
        current_user.outlook_email = payload.outlook_email.strip().lower() or None
    if payload.phone is not None:
        current_user.phone = payload.phone.strip() or None

    current_user.profile_completed = True
    db.commit()
    db.refresh(current_user)
    token = create_access_token(current_user.id, current_user.role)
    return AuthTokenResponse(access_token=token, user=UserResponse.model_validate(current_user))


@router.get("/google/status")
def google_oauth_status() -> dict:
    """Check whether Google OAuth credentials are configured."""
    settings = get_settings()
    return {
        "configured": bool(settings.google_client_id and settings.google_client_secret),
    }


@router.get("/google/login")
def google_login() -> RedirectResponse:
    """Redirect the user to Google OAuth 2.0 consent screen."""
    settings = get_settings()
    if not settings.google_client_id or not settings.google_client_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env.",
        )
    params = urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": settings.google_redirect_uri,
            "response_type": "code",
            "scope": GOOGLE_SCOPES,
            "access_type": "offline",
            "prompt": "consent select_account",
        }
    )
    return RedirectResponse(url=f"https://accounts.google.com/o/oauth2/v2/auth?{params}")


@router.get("/google/callback")
def google_callback(
    code: str | None = Query(default=None),
    error: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> RedirectResponse:
    """Handle Google OAuth callback, fetch profile, and issue app JWT."""
    settings = get_settings()
    frontend_cb = f"{settings.frontend_url.rstrip('/')}/auth/google/callback"

    if error or not code:
        return RedirectResponse(
            url=f"{frontend_cb}?{urlencode({'error': error or 'Missing authorization code.'})}"
        )

    try:
        with httpx.Client(timeout=20.0) as client:
            token_resp = client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "client_id": settings.google_client_id,
                    "client_secret": settings.google_client_secret,
                    "code": code,
                    "redirect_uri": settings.google_redirect_uri,
                    "grant_type": "authorization_code",
                },
            )
            if token_resp.status_code >= 400:
                return RedirectResponse(
                    url=f"{frontend_cb}?{urlencode({'error': f'Google token exchange failed ({token_resp.status_code})'})}"
                )
            tokens = token_resp.json()
            access_token = tokens.get("access_token", "")
            refresh_token = tokens.get("refresh_token", "")

            info_resp = client.get(
                "https://www.googleapis.com/oauth2/v2/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if info_resp.status_code >= 400:
                return RedirectResponse(
                    url=f"{frontend_cb}?{urlencode({'error': 'Could not fetch Google profile.'})}"
                )
            profile = info_resp.json()
    except httpx.RequestError as exc:
        return RedirectResponse(url=f"{frontend_cb}?{urlencode({'error': str(exc)})}")

    google_id = str(profile.get("id", "")).strip()
    raw_email = str(profile.get("email", "")).strip().lower()
    display_name = str(profile.get("name") or raw_email.split("@")[0] or "Student").strip()

    if not raw_email or not google_id:
        return RedirectResponse(
            url=f"{frontend_cb}?{urlencode({'error': 'Google account did not return an email.'})}"
        )

    user = db.execute(
        select(User).where((User.google_id == google_id) | (User.email == raw_email))
    ).scalar_one_or_none()

    is_new_user = user is None
    if is_new_user:
        user = User(
            name=display_name[:120],
            email=raw_email,
            password_hash=hash_password(secrets.token_urlsafe(32)),
            role="student",
            google_id=google_id,
            google_access_token=access_token,
            google_refresh_token=refresh_token or None,
        )
        db.add(user)
    else:
        user.google_id = google_id
        user.name = display_name[:120]
        user.google_access_token = access_token
        if refresh_token:
            user.google_refresh_token = refresh_token

    db.commit()
    db.refresh(user)

    try:
        from app.api.v1.calendar import push_events_to_google_calendar

        push_events_to_google_calendar(user, db)
    except Exception:
        pass

    app_jwt = create_access_token(user.id, user.role)
    needs_onboarding = is_new_user or not user.profile_completed
    query = urlencode({"token": app_jwt, "is_new": "1" if needs_onboarding else "0"})
    return RedirectResponse(url=f"{frontend_cb}?{query}")
