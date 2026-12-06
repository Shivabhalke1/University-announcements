"""Add Microsoft OAuth & profile columns to users

Revision ID: 0005_microsoft_oauth
Revises: 0004_community_chat
Create Date: 2026-12-05
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0005_microsoft_oauth"
down_revision: Union[str, None] = "0004_community_chat"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("microsoft_id", sa.String(length=128), nullable=True))
    op.add_column("users", sa.Column("department", sa.String(length=150), nullable=True))
    op.add_column("users", sa.Column("job_title", sa.String(length=150), nullable=True))
    op.add_column("users", sa.Column("microsoft_access_token", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("microsoft_refresh_token", sa.Text(), nullable=True))
    op.create_index("ix_users_microsoft_id", "users", ["microsoft_id"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_users_microsoft_id", table_name="users")
    op.drop_column("users", "microsoft_refresh_token")
    op.drop_column("users", "microsoft_access_token")
    op.drop_column("users", "job_title")
    op.drop_column("users", "department")
    op.drop_column("users", "microsoft_id")
