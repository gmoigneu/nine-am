"""Timezone offset timelines, probed once per zone from the IANA database.

The simulation grades millions of instants; calling astimezone() for each one
would dominate the runtime. Instead we probe each zone's transitions once
(Dec 2025 - Feb 2027) and answer offset lookups with a bisect.

All simulation time is integer minutes since 2026-01-01T00:00Z (negative is
fine). The Node implementation mirrors this module exactly so both languages
produce identical numbers from the same seed.
"""

from bisect import bisect_right
from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from zoneinfo import ZoneInfo

UTC = timezone.utc
BASE = datetime(2026, 1, 1, tzinfo=UTC)  # minute 0 of the simulation clock
BASE_DATE = date(2026, 1, 1)  # local-calendar day 0


def to_minutes(dt: datetime) -> int:
    return int((dt - BASE).total_seconds()) // 60


def to_datetime(minutes: int) -> datetime:
    return BASE + timedelta(minutes=minutes)


def date_for(day_index: int) -> date:
    return BASE_DATE + timedelta(days=day_index)


def _offset_min(tz: ZoneInfo, dt: datetime) -> int:
    return int(dt.astimezone(tz).utcoffset().total_seconds()) // 60


@lru_cache(maxsize=None)
def timeline(zone: str) -> tuple[tuple[int, int], ...]:
    """Sorted ((start_minute, offset_minutes), ...) covering the simulation window."""
    tz = ZoneInfo(zone)
    start = to_minutes(datetime(2025, 12, 1, tzinfo=UTC))
    end = to_minutes(datetime(2027, 2, 1, tzinfo=UTC))
    points = [(start, _offset_min(tz, to_datetime(start)))]
    prev_minute, prev_offset = points[0]
    probe = start
    while probe < end:
        probe += 60
        offset = _offset_min(tz, to_datetime(probe))
        if offset != prev_offset:
            lo, hi = prev_minute, probe  # refine the transition to the minute
            while hi - lo > 1:
                mid = (lo + hi) // 2
                if _offset_min(tz, to_datetime(mid)) == prev_offset:
                    lo = mid
                else:
                    hi = mid
            points.append((hi, offset))
            prev_offset = offset
        prev_minute = probe
    return tuple(points)


def offset_at(zone: str, minute: int) -> int:
    points = timeline(zone)
    idx = bisect_right(points, (minute, 1 << 30)) - 1
    return points[idx][1]
