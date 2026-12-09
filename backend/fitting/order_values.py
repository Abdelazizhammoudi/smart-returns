"""Shared monetary aggregates for recorded merchant order outcomes."""
from django.db.models import Q, Sum


def value_fields():
    """Return fresh aggregation expressions in integer euro cents."""
    # Total includes placed, kept and returned orders. These are order values, not profit.
    return {
        "total_value_cents": Sum("amount_cents", default=0),
        "kept_value_cents": Sum("amount_cents", filter=Q(status="kept"), default=0),
        "returned_value_cents": Sum("amount_cents", filter=Q(status="returned"), default=0),
        "pending_value_cents": Sum("amount_cents", filter=Q(status="placed"), default=0),
    }
