"""The validation suite: the Bet's Signal, executed.

Bet signal (docs/adr/0003): every user receives exactly one digest per local
calendar date, within 5 minutes of their preference (gap days may shift
forward per documented policy). We do not assert what the scheduler
*computes* - we simulate the whole of 2026 and grade what actually arrives,
in the user's true local time.

    SCHEDULER=fixed pytest tests/validation   -> green
    SCHEDULER=naive pytest tests/validation   -> the March 29 postmortem, early

The naive scheduler passes every unit test and fails every test in this file.
"""

import os

import pytest

from nineam.simulate import run
from nineam.users import build_users

SCHEDULER = os.environ.get("SCHEDULER", "fixed")


@pytest.fixture(scope="module")
def verdict():
    users = build_users(400)
    return run(users, SCHEDULER).verdict


def test_no_user_misses_a_day(verdict):
    assert verdict.never == 0, f"{verdict.never} user-days never received their digest"


def test_no_user_gets_a_duplicate(verdict):
    assert verdict.double == 0, f"{verdict.double} user-days received the digest twice"


def test_every_digest_is_on_time(verdict):
    assert verdict.late == 0, f"{verdict.late} digests arrived late (true local time)"
    assert verdict.early == 0, f"{verdict.early} digests arrived early (true local time)"
