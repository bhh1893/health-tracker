"""Restaurant Categories gain boba and coffee: the expand step (ADR 0041, amended).

Only adds. drinks stays allowed and no row moves, so an api pod still on the old code never
reads a value it does not know. The contract step, once every pod knows boba, moves drinks to
boba and stops allowing drinks.

Revision ID: 0008
Revises: 0007
"""

from alembic import op

revision = "0008"
down_revision = "0007"


def upgrade() -> None:
    # A CHECK cannot be changed in place, so it is dropped and added again, in one transaction.
    # Adding it reads the table once to verify it, which a few hundred rows a User make cheap.
    op.execute("ALTER TABLE restaurants DROP CONSTRAINT restaurants_category_check")
    op.execute(
        """
        ALTER TABLE restaurants
            ADD CONSTRAINT restaurants_category_check
            CHECK (category IN ('ate_out', 'drinks', 'boba', 'coffee', 'dessert'))
        """
    )


# No downgrade: we roll forward (ADR 0001).
