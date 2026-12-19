"""add csv import provenance and extended error metadata

Revision ID: 0002_csv_import_provenance
Revises: 0001_initial_schema
Create Date: 2026-12-19 06:40:00
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0002_csv_import_provenance"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("data_imports") as batch_op:
        batch_op.add_column(sa.Column("duplicate_rows", sa.Integer(), nullable=False, server_default="0"))
        batch_op.add_column(sa.Column("imported_rows", sa.Integer(), nullable=False, server_default="0"))
        batch_op.add_column(sa.Column("file_path", sa.String(length=500), nullable=True))
        batch_op.add_column(sa.Column("file_size_bytes", sa.Integer(), nullable=False, server_default="0"))
        batch_op.add_column(sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True))

    with op.batch_alter_table("import_errors") as batch_op:
        batch_op.add_column(sa.Column("error_type", sa.String(length=60), nullable=False, server_default="validation_error"))
        batch_op.add_column(sa.Column("suggested_fix", sa.Text(), nullable=True))
        batch_op.create_index("ix_import_errors_type", ["error_type"])

    with op.batch_alter_table("daily_campaign_metrics") as batch_op:
        batch_op.add_column(sa.Column("import_id", sa.String(length=36), nullable=True))
        batch_op.create_index("ix_daily_campaign_metrics_import_id", ["import_id"])
        batch_op.create_foreign_key(
            "fk_daily_campaign_metrics_import_id_data_imports",
            "data_imports",
            ["import_id"],
            ["id"],
            ondelete="SET NULL",
        )


def downgrade() -> None:
    with op.batch_alter_table("daily_campaign_metrics") as batch_op:
        batch_op.drop_constraint("fk_daily_campaign_metrics_import_id_data_imports", type_="foreignkey")
        batch_op.drop_index("ix_daily_campaign_metrics_import_id")
        batch_op.drop_column("import_id")

    with op.batch_alter_table("import_errors") as batch_op:
        batch_op.drop_index("ix_import_errors_type")
        batch_op.drop_column("suggested_fix")
        batch_op.drop_column("error_type")

    with op.batch_alter_table("data_imports") as batch_op:
        batch_op.drop_column("completed_at")
        batch_op.drop_column("file_size_bytes")
        batch_op.drop_column("file_path")
        batch_op.drop_column("imported_rows")
        batch_op.drop_column("duplicate_rows")
