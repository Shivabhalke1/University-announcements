"""Add Google OAuth columns to users

Revision ID: 0006_google_oauth
Revises: 0005_microsoft_oauth
Create Date: 2026-12-05
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0006_google_oauth"
down_revision: Union[str, None] = "0005_microsoft_oauth"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("google_id", sa.String(length=128), nullable=True))
    op.add_column("users", sa.Column("google_access_token", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("google_refresh_token", sa.Text(), nullable=True))
    op.create_index("ix_users_google_id", "users", ["google_id"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_users_google_id", table_name="users")
    op.drop_column("users", "google_refresh_token")
    op.drop_column("users", "google_access_token")
    op.drop_column("users", "google_id")
