"""Add users, communities, community_memberships, and announcement community_id

Revision ID: 0003_communities_and_auth
Revises: 0002_audience_and_drafts
Create Date: 2026-12-05
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0003_communities_and_auth"
down_revision: Union[str, None] = "0002_audience_and_drafts"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=30), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "role IN ('student', 'community_admin', 'college_admin')", name="ck_users_role"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_role", "users", ["role"])

    op.create_table(
        "communities",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=180), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("category", sa.String(length=60), nullable=False),
        sa.Column("invite_code", sa.String(length=24), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_communities_invite_code", "communities", ["invite_code"], unique=True)

    op.create_table(
        "community_memberships",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("community_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("member_role", sa.String(length=20), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("requested_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("approved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("approved_by", sa.Uuid(), nullable=True),
        sa.CheckConstraint("member_role IN ('admin', 'member')", name="ck_membership_role"),
        sa.CheckConstraint(
            "status IN ('pending', 'approved', 'rejected')", name="ck_membership_status"
        ),
        sa.ForeignKeyConstraint(["approved_by"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["community_id"], ["communities.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("community_id", "user_id", name="uq_community_membership_user"),
    )
    op.create_index(
        "ix_community_memberships_community_id", "community_memberships", ["community_id"]
    )
    op.create_index("ix_community_memberships_user_id", "community_memberships", ["user_id"])
    op.create_index("ix_community_memberships_status", "community_memberships", ["status"])

    op.add_column(
        "announcements",
        sa.Column("community_id", sa.Uuid(), nullable=True),
    )
    op.create_index("ix_announcements_community_id", "announcements", ["community_id"])
    op.create_foreign_key(
        "fk_announcements_community_id",
        "announcements",
        "communities",
        ["community_id"],
        ["id"],
        ondelete="CASCADE",
    )


def downgrade() -> None:
    op.drop_constraint("fk_announcements_community_id", "announcements", type_="foreignkey")
    op.drop_index("ix_announcements_community_id", table_name="announcements")
    op.drop_column("announcements", "community_id")
    op.drop_index("ix_community_memberships_status", table_name="community_memberships")
    op.drop_index("ix_community_memberships_user_id", table_name="community_memberships")
    op.drop_index("ix_community_memberships_community_id", table_name="community_memberships")
    op.drop_table("community_memberships")
    op.drop_index("ix_communities_invite_code", table_name="communities")
    op.drop_table("communities")
    op.drop_index("ix_users_role", table_name="users")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
