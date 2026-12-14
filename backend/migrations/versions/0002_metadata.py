"""Preserve unverified embedded PDF metadata separately from verified source identity."""

from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "documents",
        sa.Column("source_metadata", sa.JSON, nullable=False, server_default="{}"),
    )


def downgrade():
    op.drop_column("documents", "source_metadata")
