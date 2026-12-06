"""Add role-based admin roles and target_department on announcements

Revision ID: 0009_role_based_admins
Revises: 0008_notice_scope
Create Date: 2026-12-05
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0009_role_based_admins"
down_revision: Union[str, None] = "0008_notice_scope"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_constraint("ck_users_role", "users", type_="check")
    op.create_check_constraint(
        "ck_users_role",
        "users",
        "role IN ('student', 'community_admin', 'college_admin', 'dept_admin', 'general_admin', 'superadmin')",
    )

    op.add_column(
        "announcements",
        sa.Column("target_department", sa.String(length=150), nullable=True),
    )
    op.create_index("ix_announcements_target_department", "announcements", ["target_department"])


def downgrade() -> None:
    op.drop_index("ix_announcements_target_department", table_name="announcements")
    op.drop_column("announcements", "target_department")
    op.drop_constraint("ck_users_role", "users", type_="check")
    op.create_check_constraint(
        "ck_users_role",
        "users",
        "role IN ('student', 'community_admin', 'college_admin')",
    )
