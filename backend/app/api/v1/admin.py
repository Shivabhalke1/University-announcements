from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete as sql_delete, or_, select
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user, hash_password
from app.models.community import (
    Community,
    CommunityChatCursor,
    CommunityMembership,
    CommunityMessage,
    User,
)
from app.schemas.community import AdminCreateUserRequest, UserResponse

router = APIRouter(tags=["Admin & Super Admin"])

ADMIN_ROLES = ("superadmin", "general_admin", "dept_admin", "college_admin")


def require_admin_user(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role not in ADMIN_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required.",
        )
    return current_user


def require_superadmin_user(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "superadmin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super Admin access required.",
        )
    return current_user


@router.get("/api/v1/admin/students", response_model=list[UserResponse])
def list_department_students(
    department: str | None = Query(default=None),
    q: str | None = Query(default=None),
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    """List registered students, scoped automatically to the Department Admin's branch."""
    stmt = select(User).where(User.role.in_(("student", "community_admin")))

    if current_user.role == "dept_admin":
        if not current_user.department:
            return []
        stmt = stmt.where(User.department == current_user.department)
    elif department:
        stmt = stmt.where(User.department == department)

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                User.name.ilike(pattern),
                User.email.ilike(pattern),
                User.srn.ilike(pattern),
                User.class_section.ilike(pattern),
                User.outlook_email.ilike(pattern),
            )
        )

    students = db.execute(stmt.order_by(User.created_at.desc())).scalars().all()
    return [UserResponse.model_validate(s) for s in students]


@router.get("/api/v1/superadmin/admins", response_model=list[UserResponse])
def list_admin_accounts(
    _superadmin: User = Depends(require_superadmin_user),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    """List all Department Admin and General Admin accounts (Super Admin only)."""
    admins = (
        db.execute(
            select(User)
            .where(User.role.in_(("superadmin", "general_admin", "dept_admin", "college_admin")))
            .order_by(User.created_at.desc())
        )
        .scalars()
        .all()
    )
    return [UserResponse.model_validate(a) for a in admins]


@router.post(
    "/api/v1/superadmin/admins",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_admin_account(
    payload: AdminCreateUserRequest,
    _superadmin: User = Depends(require_superadmin_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Create a Department Admin (e.g. CSE_AIML, CSE_AIDS) or General Admin (Super Admin only)."""
    if payload.role == "dept_admin" and not (payload.department and payload.department.strip()):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Department is required when creating a Department Admin.",
        )

    normalized_email = payload.email.strip().lower()
    existing = db.execute(select(User).where(User.email == normalized_email)).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    admin_user = User(
        name=payload.name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        department=payload.department.strip() if payload.department else None,
        profile_completed=True,
    )
    db.add(admin_user)
    db.commit()
    db.refresh(admin_user)
    return UserResponse.model_validate(admin_user)


@router.delete("/api/v1/superadmin/admins/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_admin_account(
    user_id: UUID,
    superadmin: User = Depends(require_superadmin_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a Department Admin or General Admin account (Super Admin only)."""
    delete_user_completely(user_id=user_id, superadmin=superadmin, db=db)


@router.get("/api/v1/superadmin/users", response_model=list[UserResponse])
def list_all_users_for_superadmin(
    role: str | None = Query(default=None),
    department: str | None = Query(default=None),
    q: str | None = Query(default=None),
    _superadmin: User = Depends(require_superadmin_user),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    """List all student and admin accounts across the platform (Super Admin only)."""
    stmt = select(User)
    if role:
        stmt = stmt.where(User.role == role)
    if department:
        stmt = stmt.where(User.department == department)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                User.name.ilike(pattern),
                User.email.ilike(pattern),
                User.srn.ilike(pattern),
                User.outlook_email.ilike(pattern),
                User.class_section.ilike(pattern),
            )
        )
    users = db.execute(stmt.order_by(User.created_at.desc())).scalars().all()
    return [UserResponse.model_validate(u) for u in users]


@router.delete("/api/v1/superadmin/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user_completely(
    user_id: UUID,
    superadmin: User = Depends(require_superadmin_user),
    db: Session = Depends(get_db),
) -> None:
    """Completely purge a student or admin account and all related records across the project."""
    if user_id == superadmin.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own Super Admin account.")
    target = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=404, detail="User account not found.")
    if target.role == "superadmin":
        raise HTTPException(status_code=403, detail="Cannot delete a Super Admin account.")

    # Purge communities created by this user (and their child records)
    owned_communities = db.execute(
        select(Community).where(Community.created_by == user_id)
    ).scalars().all()
    for comm in owned_communities:
        db.delete(comm)

    # Purge chat cursors, messages, and memberships belonging to this user
    db.execute(sql_delete(CommunityChatCursor).where(CommunityChatCursor.user_id == user_id))
    db.execute(sql_delete(CommunityMessage).where(CommunityMessage.sender_id == user_id))
    db.execute(sql_delete(CommunityMembership).where(CommunityMembership.user_id == user_id))

    db.delete(target)
    db.commit()
