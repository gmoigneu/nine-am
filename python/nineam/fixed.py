"""The scheduler that survived March.

One decision (ADR-0002): store IANA timezone identifiers, never offsets.
One contract (ADR-0003): exactly one digest per (user, local calendar date);
nonexistent wall times shift forward past the gap; ambiguous wall times take
the first occurrence.

Python's PEP 495 fold=0 semantics give both policies for free, which is the
point: lean on the platform's timezone machinery instead of reimplementing
it. (Node side: Temporal with disambiguation 'compatible' - same semantics.)
"""

from datetime import timezone
from functools import lru_cache
from zoneinfo import ZoneInfo
import datetime as dt

from .tzdb import date_for, to_minutes


@lru_cache(maxsize=None)
def send_instant(zone: str, day_index: int, pref: int) -> tuple[int, int]:
    """(UTC send minute, actual local wall minutes) for one user-day.

    The wall minutes equal `pref` on normal days and shift forward on gap
    days (a 02:30 preference resolves to 03:30 on spring-forward day).
    """
    day = date_for(day_index)
    local = dt.datetime(
        day.year, day.month, day.day, pref // 60, pref % 60, tzinfo=ZoneInfo(zone)
    )  # fold=0: gaps shift forward, ambiguities pick the first occurrence
    utc = local.astimezone(timezone.utc)
    wall = utc.astimezone(ZoneInfo(zone))
    return to_minutes(utc), wall.hour * 60 + wall.minute
