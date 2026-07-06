"""The scheduler the agent shipped in November. Every test was green.

Three sins, each invisible in a January test run:

  1. It stores the user's UTC offset - an integer captured at signup -
     instead of their IANA timezone. Offsets go stale twice a year.
  2. The mobile app "helpfully" refreshes that stored offset whenever the
     user opens it. So after a DST switch, lateness silently self-heals over
     the following week as users happen to open the app. Nobody files a bug.
  3. It matches the wall clock by string equality, because 09:00 obviously
     happens exactly once per day. DST breaks that assumption in both
     directions: a forward jump skips wall-clock minutes (digest never sent),
     a backward jump replays them (digest sent twice).

`make gate` runs ruff's DTZ rules on this file. It does not go well.
"""

from datetime import datetime, timedelta


def local_now(utc_now: datetime, offset_minutes: int) -> datetime:
    # utc_now arrives naive: "the server is always UTC, why carry tzinfo?"
    return utc_now + timedelta(minutes=offset_minutes)


def is_send_minute(local: datetime, pref: str) -> bool:
    return local.strftime("%H:%M") == pref


def stamp() -> str:
    """Timestamp for the delivery log."""
    return datetime.utcnow().isoformat()  # DTZ003: exactly what `make gate` exists to catch


def sends_in_segment(start: int, end: int, offset: int, pref: int) -> range:
    """Every minute in [start, end) where the *computed* local wall clock
    reads `pref`. This is the event-accelerated equivalent of polling
    is_send_minute() every minute; the simulation uses it so a 50k-user year
    runs in seconds. Times are integer minutes since 2026-01-01T00:00Z.
    """
    first = start + (pref - (start + offset)) % 1440
    return range(first, end, 1440)
