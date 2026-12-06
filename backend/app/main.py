from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from app.api.v1.admin import router as admin_router
from app.api.v1.announcements import router as announcements_router
from app.api.v1.auth import router as auth_router
from app.api.v1.calendar import router as calendar_router
from app.api.v1.chat import router as chat_router
from app.api.v1.communities import router as communities_router
from app.api.v1.dashboard import router as dashboard_router
from app.api.v1.health import router as health_router
from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.community import User

settings = get_settings()


def seed_superadmin() -> None:
    """Ensure the env-configured Super Admin account exists in the database."""
    if not settings.superadmin_email or not settings.superadmin_password:
        return
    email = settings.superadmin_email.strip().lower()
    db = SessionLocal()
    try:
        existing = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if existing is None:
            db.add(
                User(
                    name="Super Admin",
                    email=email,
                    password_hash=hash_password(settings.superadmin_password),
                    role="superadmin",
                    profile_completed=True,
                )
            )
            db.commit()
        elif existing.role != "superadmin":
            existing.role = "superadmin"
            db.commit()
    except SQLAlchemyError:
        db.rollback()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    seed_superadmin()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Project NOIR (M50) — AI-powered University Announcement Summarizer REST API "
        "for REVA University."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Admin-Key"],
)


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(_request: Request, _exc: SQLAlchemyError) -> JSONResponse:
    return JSONResponse(
        status_code=503,
        content={
            "detail": "Database service is currently unavailable. Please verify PostgreSQL connection.",
        },
    )


app.include_router(health_router)
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(calendar_router)
app.include_router(communities_router)
app.include_router(chat_router)
app.include_router(announcements_router)
app.include_router(dashboard_router)
