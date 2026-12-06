"""Add community_messages and community_chat_cursors tables

Revision ID: 0004_community_chat
Revises: 0003_communities_and_auth
Create Date: 2026-12-05
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0004_community_chat"
down_revision: Union[str, None] = "0003_communities_and_auth"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "community_messages",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("community_id", sa.Uuid(), nullable=False),
        sa.Column("sender_id", sa.Uuid(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["community_id"], ["communities.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["sender_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_community_messages_community_id", "community_messages", ["community_id"])
    op.create_index("ix_community_messages_sender_id", "community_messages", ["sender_id"])
    op.create_index("ix_community_messages_created_at", "community_messages", ["created_at"])

    op.create_table(
        "community_chat_cursors",
        sa.Column("community_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("last_read_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["community_id"], ["communities.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("community_id", "user_id"),
    )


def downgrade() -> None:
    op.drop_table("community_chat_cursors")
    op.drop_index("ix_community_messages_created_at", table_name="community_messages")
    op.drop_index("ix_community_messages_sender_id", table_name="community_messages")
    op.drop_index("ix_community_messages_community_id", table_name="community_messages")
    op.drop_table("community_messages")
