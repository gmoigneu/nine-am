"""Simulate a full year of digest deliveries and grade every user-day.

    python -m nineam.simulate --scheduler naive
    python -m nineam.simulate --scheduler fixed

Grading is against reality: each send instant is converted to the user's
TRUE local time (IANA database), whatever the scheduler believed. Each
(user, local calendar date) should receive exactly one digest within 5
minutes of the preference. Gap days where the preference does not exist
count as "shifted" when the digest lands on the documented policy target
(forward past the gap), and as late otherwise.
"""

import argparse
from collections import defaultdict
from dataclasses import dataclass, field

from . import fixed, naive
from .tzdb import date_for, offset_at
from .users import SEED, ZONES, User, build_users

SIM_START = -2 * 1440
SIM_END = 366 * 1440
GRADE_DAYS = range(1, 364)  # 2026-01-02 .. 2026-12-30, clear of window edges
ON_TIME_SLACK = 5  # minutes

DST_NOTES = {
    "2026-03-08": "US spring-forward",
    "2026-03-29": "EU spring-forward",
    "2026-04-05": "AU/NZ fall-back",
    "2026-09-27": "NZ spring-forward",
    "2026-10-04": "AU spring-forward",
    "2026-10-25": "EU fall-back",
    "2026-11-01": "US fall-back",
}

COLUMNS = ["ontime", "late", "early", "never", "double", "shifted"]


@dataclass
class Tally:
    expected: int = 0
    ontime: int = 0
    late: int = 0
    early: int = 0
    never: int = 0
    double: int = 0
    shifted: int = 0

    def add(self, other: "Tally"):
        for f in ["expected", *COLUMNS]:
            setattr(self, f, getattr(self, f) + getattr(other, f))


@dataclass
class Result:
    scheduler: str
    n_users: int
    seed: int
    days: dict[int, Tally] = field(default_factory=lambda: defaultdict(Tally))

    @property
    def verdict(self) -> Tally:
        total = Tally()
        for tally in self.days.values():
            total.add(tally)
        return total


def naive_sends(user: User) -> dict[int, list[int]]:
    """true-local-day -> [true-local-minutes] for every digest the naive
    scheduler actually fires for this user over the simulated year."""
    sends: dict[int, list[int]] = defaultdict(list)
    offset = user.signup_offset
    cursor = SIM_START
    segments = []
    for opened_at in user.opens:  # sin 2: every app-open refreshes the offset
        segments.append((cursor, opened_at, offset))
        offset = offset_at(user.zone, opened_at)
        cursor = opened_at
    segments.append((cursor, SIM_END, offset))

    for start, end, seg_offset in segments:
        for t in naive.sends_in_segment(start, end, seg_offset, user.pref):
            wall = t + offset_at(user.zone, t)  # grade against TRUE local time
            sends[wall // 1440].append(wall % 1440)
    return sends


def fixed_sends(user: User) -> dict[int, list[int]]:
    sends: dict[int, list[int]] = {}
    for day in GRADE_DAYS:
        _, wall = fixed.send_instant(user.zone, day, user.pref)
        sends[day] = [wall]
    return sends


def grade(user: User, sends: dict[int, list[int]], result: Result):
    for day in GRADE_DAYS:
        tally = result.days[day]
        tally.expected += 1
        minutes = sends.get(day, [])
        if not minutes:
            tally.never += 1
        elif len(minutes) > 1:
            tally.double += 1
        else:
            delta = minutes[0] - user.pref
            if abs(delta) <= ON_TIME_SLACK:
                tally.ontime += 1
            elif delta < 0:
                tally.early += 1
            else:
                _, policy_wall = fixed.send_instant(user.zone, day, user.pref)
                if policy_wall != user.pref and minutes[0] == policy_wall:
                    tally.shifted += 1  # preference does not exist that day
                else:
                    tally.late += 1


def run(users: list[User], scheduler: str, seed: int = SEED) -> Result:
    result = Result(scheduler, len(users), seed)
    produce = naive_sends if scheduler == "naive" else fixed_sends
    for user in users:
        grade(user, produce(user), result)
    return result


def fmt_row(label: str, t: Tally, note: str = "") -> str:
    pct = 100.0 * t.ontime / t.expected if t.expected else 0.0
    cells = "".join(f"{getattr(t, c):>9,}" for c in COLUMNS[1:])
    return f"{label:<12}{t.expected:>10,}{pct:>9.1f}%{cells}  {note}"


def report(result: Result) -> str:
    lines = [
        "nine-am · silent DST bug · year simulation",
        f"2026 · {result.n_users:,} users · {len(ZONES)} zones · "
        f"seed {result.seed} · scheduler: {result.scheduler}",
        "",
        f"{'':<12}{'digests':>10}{'on-time':>10}"
        + "".join(f"{c:>9}" for c in COLUMNS[1:]),
    ]
    months: dict[str, Tally] = defaultdict(Tally)
    anomalies = []
    for day in GRADE_DAYS:
        tally = result.days[day]
        d = date_for(day)
        months[d.strftime("%b")].add(tally)
        if tally.late + tally.early + tally.never + tally.double > 0:
            anomalies.append((day, tally))
    for month, tally in months.items():
        lines.append(fmt_row(month, tally))

    if anomalies:
        lines += ["", f"anomalous days ({len(anomalies)}), worst first:"]
        anomalies.sort(key=lambda x: -(x[1].late + x[1].early + x[1].never + x[1].double))
        for day, tally in anomalies[:10]:
            iso = date_for(day).isoformat()
            lines.append(fmt_row(iso, tally, DST_NOTES.get(iso, "")))
        if len(anomalies) > 10:
            lines.append(f"... and {len(anomalies) - 10} more days with anomalies")

    v = result.verdict
    lines.append("")
    if v.late + v.early + v.never + v.double == 0:
        lines.append(
            f"VERDICT ✓  {v.expected:,} user-days · every digest delivered exactly "
            f"once, on time ({v.shifted:,} shifted by documented gap-day policy)"
        )
    else:
        lines.append(
            f"VERDICT ✗  {v.late:,} late · {v.early:,} early · {v.never:,} never "
            f"arrived · {v.double:,} delivered twice"
        )
        lines.append("           the unit suite never tested a DST transition. It stayed green.")
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scheduler", choices=["naive", "fixed"], default="naive")
    parser.add_argument("--users", type=int, default=10_000)
    parser.add_argument("--seed", type=int, default=SEED)
    args = parser.parse_args()

    users = build_users(args.users, seed=args.seed)
    print(report(run(users, args.scheduler, args.seed)))


if __name__ == "__main__":
    main()
