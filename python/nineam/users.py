"""Deterministic user population.

The RNG is a Park-Miller LCG implemented identically in Python and Node
(48271 * state stays below 2^47, so it is exact in JS doubles). Same seed,
same draw order, same users - which is why both languages report the same
verdict.
"""

from dataclasses import dataclass
from datetime import datetime

from .tzdb import UTC, offset_at, to_minutes

SEED = 20260329
APP_OPEN_DAILY_P = 0.35  # chance a user opens the mobile app on a given day
SIGNUP_INSTANT = to_minutes(datetime(2025, 12, 15, 12, 0, tzinfo=UTC))

ZONES = [
    ("Europe/Berlin", 20),
    ("Europe/Paris", 16),
    ("Europe/London", 14),
    ("Europe/Madrid", 8),
    ("Europe/Warsaw", 6),
    ("America/New_York", 8),
    ("America/Chicago", 4),
    ("America/Los_Angeles", 6),
    ("Asia/Tokyo", 6),
    ("Asia/Kolkata", 4),
    ("Australia/Sydney", 5),
    ("Pacific/Auckland", 3),
]

# Digest-time preference, minutes after local midnight.
# The 02:30 crowd exists so the nonexistent/ambiguous wall-time cases are real.
PREFS = [
    (540, 88),  # 09:00
    (480, 6),   # 08:00
    (450, 4),   # 07:30
    (150, 2),   # 02:30
]


class Rng:
    M = 0x7FFFFFFF  # 2^31 - 1

    def __init__(self, seed: int):
        self.state = seed % self.M or 1

    def _next(self) -> int:
        self.state = (self.state * 48271) % self.M
        return self.state

    def float(self) -> float:
        return self._next() / self.M

    def int(self, n: int) -> int:
        return self._next() % n


def weighted(pairs, r: float):
    total = sum(w for _, w in pairs)
    x = r * total
    acc = 0
    for value, weight in pairs:
        acc += weight
        if x < acc:
            return value
    return pairs[-1][0]


@dataclass
class User:
    id: int
    zone: str
    pref: int  # minutes after local midnight
    signup_offset: int  # UTC offset in minutes, captured once at signup (the sin)
    opens: list[int]  # app-open instants, minutes since BASE, ascending


def build_users(n: int, days: int = 365, seed: int = SEED) -> list[User]:
    rng = Rng(seed)
    users = []
    for i in range(n):
        zone = weighted(ZONES, rng.float())
        pref = weighted(PREFS, rng.float())
        opens = []
        for day in range(days):
            if rng.float() < APP_OPEN_DAILY_P:
                opens.append(day * 1440 + rng.int(1440))
        users.append(User(i, zone, pref, offset_at(zone, SIGNUP_INSTANT), opens))
    return users
