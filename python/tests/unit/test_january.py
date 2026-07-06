"""The unit suite that shipped with the naive scheduler. All green.

Every date in this file is in January. That is the camouflage: each function
is correct in isolation on a quiet winter day. The bug lives in the gap
between these tests and a calendar year - which is exactly what the
validation suite (tests/validation) exists to close.
"""

from datetime import datetime, timedelta, timezone

from nineam import fixed, naive
from nineam.tzdb import to_datetime

BERLIN_WINTER_OFFSET = 60  # what signup stored for a Berlin user in December


def test_digest_goes_out_at_nine_local():
    utc_now = datetime(2026, 1, 15, 8, 0)  # naive "UTC", as the server passes it
    local = naive.local_now(utc_now, BERLIN_WINTER_OFFSET)
    assert naive.is_send_minute(local, "09:00")


def test_no_send_on_any_other_minute():
    utc_now = datetime(2026, 1, 15, 8, 1)
    local = naive.local_now(utc_now, BERLIN_WINTER_OFFSET)
    assert not naive.is_send_minute(local, "09:00")


def test_exactly_one_send_minute_per_day():
    midnight = datetime(2026, 1, 15, 0, 0)
    hits = sum(
        naive.is_send_minute(
            naive.local_now(midnight + timedelta(minutes=m), BERLIN_WINTER_OFFSET), "09:00"
        )
        for m in range(1440)
    )
    assert hits == 1  # "09:00 happens exactly once per day" ... in January


def test_fixed_scheduler_agrees_with_naive_in_january():
    utc_minute, wall = fixed.send_instant("Europe/Berlin", 14, 540)  # 2026-01-15, 09:00
    assert wall == 540
    assert to_datetime(utc_minute) == datetime(2026, 1, 15, 8, 0, tzinfo=timezone.utc)
