"""Property-based check on the fixed scheduler's wall-time resolution.

Hypothesis sweeps arbitrary (zone, day, preference) combinations - including
the nonexistent and ambiguous wall times around every DST transition - and
asserts the ADR-0003 contract holds for all of them.
"""

from hypothesis import given, settings
from hypothesis import strategies as st

from nineam import fixed
from nineam.tzdb import offset_at
from nineam.users import ZONES

zones = st.sampled_from([z for z, _ in ZONES])
days = st.integers(min_value=1, max_value=363)
prefs = st.integers(min_value=0, max_value=1439)


@settings(max_examples=500, deadline=None)
@given(zone=zones, day=days, pref=prefs)
def test_resolution_contract(zone, day, pref):
    utc_minute, wall = fixed.send_instant(zone, day, pref)

    # The UTC instant really does read `wall` on the user's true local clock.
    true_wall_abs = utc_minute + offset_at(zone, utc_minute)
    assert true_wall_abs % 1440 == wall

    # Never earlier than asked; shifts stay within the largest DST gap.
    shift = (wall - pref) % 1440
    assert shift <= 120, f"{zone} day {day} pref {pref}: shifted {shift} minutes"
