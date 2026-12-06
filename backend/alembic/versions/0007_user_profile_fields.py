"""Add academic profile fields to users

Revision ID: 0007_user_profile_fields
Revises: 0006_google_oauth
Create Date: 2026-12-05
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0007_user_profile_fields"
down_revision: Union[str, None] = "0006_google_oauth"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("srn", sa.String(length=40), nullable=True))
    op.add_column("users", sa.Column("class_section", sa.String(length=40), nullable=True))
    op.add_column("users", sa.Column("semester", sa.String(length=30), nullable=True))
    op.add_column("users", sa.Column("outlook_email", sa.String(length=255), nullable=True))
    op.add_column("users", sa.Column("phone", sa.String(length=30), nullable=True))
    op.add_column(
        "users",
        sa.Column(
            "profile_completed",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )


def downgrade() -> None:
    op.drop_column("users", "profile_completed")
    op.drop_column("users", "phone")
    op.drop_column("users", "outlook_email")
    op.drop_column("users", "semester")
    op.drop_column("users", "class_section")
    op.drop_column("users", "srn")
