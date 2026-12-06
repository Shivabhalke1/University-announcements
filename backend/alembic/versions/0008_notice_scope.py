"""Add notice_scope column to announcements

Revision ID: 0008_notice_scope
Revises: 0007_user_profile_fields
Create Date: 2026-12-05
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0008_notice_scope"
down_revision: Union[str, None] = "0007_user_profile_fields"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "announcements",
        sa.Column(
            "notice_scope",
            sa.String(length=30),
            nullable=False,
            server_default="university",
        ),
    )
    op.create_index("ix_announcements_notice_scope", "announcements", ["notice_scope"])
    op.create_check_constraint(
        "ck_announcements_notice_scope",
        "announcements",
        "notice_scope IN ('university', 'department', 'class_section', 'placements')",
    )


def downgrade() -> None:
    op.drop_constraint("ck_announcements_notice_scope", "announcements", type_="check")
    op.drop_index("ix_announcements_notice_scope", table_name="announcements")
    op.drop_column("announcements", "notice_scope")
