"""add xray v26 features to hosts

Revision ID: 8f1e2d3c4b5a
Revises: 2b231de97dc3
Create Date: 2026-10-21 09:30:00.000000

"""
import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision = '8f1e2d3c4b5a'
down_revision = '2b231de97dc3'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('hosts', sa.Column('pinned_peer_cert_sha256', sa.String(length=64), nullable=True))
    op.add_column('hosts', sa.Column('verify_peer_cert_by_name', sa.String(length=256), nullable=True))
    op.add_column('hosts', sa.Column('ech_setting', sa.String(length=256), nullable=True))
    op.add_column('hosts', sa.Column('finalmask_setting', sa.String(length=2000), nullable=True))


def downgrade() -> None:
    op.drop_column('hosts', 'finalmask_setting')
    op.drop_column('hosts', 'ech_setting')
    op.drop_column('hosts', 'verify_peer_cert_by_name')
    op.drop_column('hosts', 'pinned_peer_cert_sha256')
