"""Initial schema for announcements and ai_summaries

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-05
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    json_type = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")

    op.create_table(
        "announcements",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=500), nullable=False),
        sa.Column("original_text", sa.Text(), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=True),
        sa.Column("file_url", sa.String(length=512), nullable=True),
        sa.Column("category", sa.String(length=100), nullable=False),
        sa.Column("priority", sa.String(length=20), nullable=False),
        sa.Column("priority_reason", sa.Text(), nullable=True),
        sa.Column("source_type", sa.String(length=20), nullable=False),
        sa.Column("processing_status", sa.String(length=20), nullable=False),
        sa.Column("content_hash", sa.String(length=64), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("source_type IN ('pdf', 'text')", name="ck_announcements_source_type"),
        sa.CheckConstraint(
            "priority IN ('HIGH', 'MEDIUM', 'LOW')", name="ck_announcements_priority"
        ),
        sa.CheckConstraint(
            "processing_status IN ('pending', 'processing', 'completed', 'failed')",
            name="ck_announcements_processing_status",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_announcements_category", "announcements", ["category"])
    op.create_index("ix_announcements_priority", "announcements", ["priority"])
    op.create_index("ix_announcements_processing_status", "announcements", ["processing_status"])
    op.create_index("ix_announcements_content_hash", "announcements", ["content_hash"])
    op.create_index(
        "ix_announcements_category_priority", "announcements", ["category", "priority"]
    )
    op.create_index("ix_announcements_created_at", "announcements", ["created_at"])

    op.create_table(
        "ai_summaries",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("announcement_id", sa.Uuid(), nullable=False),
        sa.Column("organization", sa.String(length=255), nullable=True),
        sa.Column("event_name", sa.String(length=255), nullable=True),
        sa.Column("short_summary", sa.Text(), nullable=False),
        sa.Column("detailed_summary", sa.Text(), nullable=False),
        sa.Column("main_purpose", sa.Text(), nullable=False),
        sa.Column("student_friendly_explanation", sa.Text(), nullable=True),
        sa.Column("important_points", json_type, nullable=False),
        sa.Column("extracted_dates", json_type, nullable=False),
        sa.Column("venue", sa.String(length=500), nullable=True),
        sa.Column("timings", sa.String(length=255), nullable=True),
        sa.Column("instructions", json_type, nullable=False),
        sa.Column("required_actions", json_type, nullable=False),
        sa.Column("contact_information", json_type, nullable=False),
        sa.Column("missing_information", json_type, nullable=False),
        sa.Column("ai_model", sa.String(length=120), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["announcement_id"], ["announcements.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("announcement_id"),
    )
    op.create_index("ix_ai_summaries_announcement_id", "ai_summaries", ["announcement_id"])


def downgrade() -> None:
    op.drop_index("ix_ai_summaries_announcement_id", table_name="ai_summaries")
    op.drop_table("ai_summaries")
    op.drop_index("ix_announcements_created_at", table_name="announcements")
    op.drop_index("ix_announcements_category_priority", table_name="announcements")
    op.drop_index("ix_announcements_content_hash", table_name="announcements")
    op.drop_index("ix_announcements_processing_status", table_name="announcements")
    op.drop_index("ix_announcements_priority", table_name="announcements")
    op.drop_index("ix_announcements_category", table_name="announcements")
    op.drop_table("announcements")
