"""Add target_audience to ai_summaries and is_published to announcements

Revision ID: 0002_audience_and_drafts
Revises: 0001_initial_schema
Create Date: 2026-12-05
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0002_audience_and_drafts"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    json_type = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")

    op.add_column(
        "announcements",
        sa.Column(
            "is_published",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("true"),
        ),
    )
    op.create_index("ix_announcements_is_published", "announcements", ["is_published"])

    op.add_column(
        "ai_summaries",
        sa.Column(
            "target_audience",
            json_type,
            nullable=False,
            server_default=sa.text("'[]'::jsonb")
            if op.get_bind().dialect.name == "postgresql"
            else sa.text("'[]'"),
        ),
    )


def downgrade() -> None:
    op.drop_column("ai_summaries", "target_audience")
    op.drop_index("ix_announcements_is_published", table_name="announcements")
    op.drop_column("announcements", "is_published")
