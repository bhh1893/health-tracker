"""drinks becomes boba: the contract step (ADR 0041, amended).

Every drinks Restaurant moves to boba, and the CHECK stops allowing drinks, so the API can
never return it again. Safe to run while 0008's pods still serve: they already read boba.
The API keeps accepting "drinks" as input meaning boba, since v1 only changes additively
(ADR 0006).

Revision ID: 0009
Revises: 0008
"""

from alembic import op

revision = "0009"
down_revision = "0008"


def upgrade() -> None:
    op.execute("UPDATE restaurants SET category = 'boba' WHERE category = 'drinks'")
    # The old CHECK allows boba already, so the rows move first and the narrower CHECK, added in
    # the same transaction, verifies that none is left behind.
    op.execute("ALTER TABLE restaurants DROP CONSTRAINT restaurants_category_check")
    op.execute(
        """
        ALTER TABLE restaurants
            ADD CONSTRAINT restaurants_category_check
            CHECK (category IN ('ate_out', 'boba', 'coffee', 'dessert'))
        """
    )


# No downgrade: we roll forward (ADR 0001).
