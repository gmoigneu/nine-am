/**
 * Simulate a full year of digest deliveries and grade every user-day.
 *
 *     npx tsx src/simulate.ts --scheduler naive
 *     npx tsx src/simulate.ts --scheduler fixed
 *
 * Grading is against reality: each send instant is converted to the user's
 * TRUE local time (IANA database), whatever the scheduler believed.
 * Mirrors python/nineam/simulate.py; same seed, same verdict.
 */

import { sendInstant } from "./fixed";
import { sendsInSegment } from "./naive";
import { BASE_MS, offsetAt } from "./tzdb";
import { SEED, User, ZONES, buildUsers } from "./users";

const SIM_START = -2 * 1440;
const SIM_END = 366 * 1440;
const GRADE_FIRST = 1; // 2026-01-02
const GRADE_LAST = 363; // 2026-12-30
const ON_TIME_SLACK = 5;

const DST_NOTES: Record<string, string> = {
  "2026-03-08": "US spring-forward",
  "2026-03-29": "EU spring-forward",
  "2026-04-05": "AU/NZ fall-back",
  "2026-09-27": "NZ spring-forward",
  "2026-10-04": "AU spring-forward",
  "2026-10-25": "EU fall-back",
  "2026-11-01": "US fall-back",
};

const COLUMNS = ["late", "early", "never", "double", "shifted"] as const;

interface Tally {
  expected: number;
  ontime: number;
  late: number;
  early: number;
  never: number;
  double: number;
  shifted: number;
}

const newTally = (): Tally =>
  ({ expected: 0, ontime: 0, late: 0, early: 0, never: 0, double: 0, shifted: 0 });

function addTally(into: Tally, from: Tally): void {
  for (const key of Object.keys(into) as Array<keyof Tally>) into[key] += from[key];
}

const isoFor = (dayIndex: number): string =>
  new Date(BASE_MS + dayIndex * 86_400_000).toISOString().slice(0, 10);

const monthFor = (dayIndex: number): string =>
  new Date(BASE_MS + dayIndex * 86_400_000).toLocaleString("en-US", {
    month: "short",
    timeZone: "UTC",
  });

/** true-local-day -> true-local-minutes of every digest the naive scheduler fires. */
function naiveSends(user: User): Map<number, number[]> {
  const sends = new Map<number, number[]>();
  const segments: Array<[number, number, number]> = [];
  let offset = user.signupOffset;
  let cursor = SIM_START;
  for (const openedAt of user.opens) {
    // sin 2: every app-open refreshes the offset
    segments.push([cursor, openedAt, offset]);
    offset = offsetAt(user.zone, openedAt);
    cursor = openedAt;
  }
  segments.push([cursor, SIM_END, offset]);

  for (const [start, end, segOffset] of segments) {
    for (const t of sendsInSegment(start, end, segOffset, user.pref)) {
      const wall = t + offsetAt(user.zone, t); // grade against TRUE local time
      const day = Math.floor(wall / 1440);
      const list = sends.get(day);
      if (list) list.push(wall - day * 1440);
      else sends.set(day, [wall - day * 1440]);
    }
  }
  return sends;
}

function fixedSends(user: User): Map<number, number[]> {
  const sends = new Map<number, number[]>();
  for (let day = GRADE_FIRST; day <= GRADE_LAST; day++) {
    sends.set(day, [sendInstant(user.zone, day, user.pref)[1]]);
  }
  return sends;
}

function grade(user: User, sends: Map<number, number[]>, days: Map<number, Tally>): void {
  for (let day = GRADE_FIRST; day <= GRADE_LAST; day++) {
    let tally = days.get(day);
    if (!tally) days.set(day, (tally = newTally()));
    tally.expected += 1;
    const minutes = sends.get(day) ?? [];
    if (minutes.length === 0) tally.never += 1;
    else if (minutes.length > 1) tally.double += 1;
    else {
      const delta = minutes[0] - user.pref;
      if (Math.abs(delta) <= ON_TIME_SLACK) tally.ontime += 1;
      else if (delta < 0) tally.early += 1;
      else {
        const policyWall = sendInstant(user.zone, day, user.pref)[1];
        if (policyWall !== user.pref && minutes[0] === policyWall) tally.shifted += 1;
        else tally.late += 1;
      }
    }
  }
}

export function run(users: User[], scheduler: "naive" | "fixed"): Map<number, Tally> {
  const days = new Map<number, Tally>();
  const produce = scheduler === "naive" ? naiveSends : fixedSends;
  for (const user of users) grade(user, produce(user), days);
  return days;
}

export function verdict(days: Map<number, Tally>): Tally {
  const total = newTally();
  for (const tally of days.values()) addTally(total, tally);
  return total;
}

const fmt = (n: number): string => n.toLocaleString("en-US");

function row(label: string, t: Tally, note = ""): string {
  const pct = t.expected ? ((100 * t.ontime) / t.expected).toFixed(1) : "0.0";
  const cells = COLUMNS.map((c) => fmt(t[c]).padStart(9)).join("");
  return `${label.padEnd(12)}${fmt(t.expected).padStart(10)}${(pct + "%").padStart(10)}${cells}  ${note}`;
}

function report(days: Map<number, Tally>, scheduler: string, nUsers: number): string {
  const lines = [
    "nine-am · silent DST bug · year simulation",
    `2026 · ${fmt(nUsers)} users · ${ZONES.length} zones · seed ${SEED} · scheduler: ${scheduler}`,
    "",
    `${"".padEnd(12)}${"digests".padStart(10)}${"on-time".padStart(10)}` +
      COLUMNS.map((c) => c.padStart(9)).join(""),
  ];

  const months = new Map<string, Tally>();
  const anomalies: Array<[number, Tally]> = [];
  for (let day = GRADE_FIRST; day <= GRADE_LAST; day++) {
    const tally = days.get(day)!;
    const month = monthFor(day);
    let acc = months.get(month);
    if (!acc) months.set(month, (acc = newTally()));
    addTally(acc, tally);
    if (tally.late + tally.early + tally.never + tally.double > 0) anomalies.push([day, tally]);
  }
  for (const [month, tally] of months) lines.push(row(month, tally));

  if (anomalies.length > 0) {
    lines.push("", `anomalous days (${anomalies.length}), worst first:`);
    anomalies.sort(
      (a, b) =>
        b[1].late + b[1].early + b[1].never + b[1].double -
        (a[1].late + a[1].early + a[1].never + a[1].double),
    );
    for (const [day, tally] of anomalies.slice(0, 10)) {
      const iso = isoFor(day);
      lines.push(row(iso, tally, DST_NOTES[iso] ?? ""));
    }
    if (anomalies.length > 10) {
      lines.push(`... and ${anomalies.length - 10} more days with anomalies`);
    }
  }

  const v = verdict(days);
  lines.push("");
  if (v.late + v.early + v.never + v.double === 0) {
    lines.push(
      `VERDICT ✓  ${fmt(v.expected)} user-days · every digest delivered exactly once, ` +
        `on time (${fmt(v.shifted)} shifted by documented gap-day policy)`,
    );
  } else {
    lines.push(
      `VERDICT ✗  ${fmt(v.late)} late · ${fmt(v.early)} early · ${fmt(v.never)} never ` +
        `arrived · ${fmt(v.double)} delivered twice`,
    );
    lines.push("           the unit suite never tested a DST transition. It stayed green.");
  }
  return lines.join("\n");
}

function arg(name: string, fallback: string): string {
  const idx = process.argv.indexOf(`--${name}`);
  return idx >= 0 ? process.argv[idx + 1] : fallback;
}

if (process.argv[1]?.endsWith("simulate.ts")) {
  const scheduler = arg("scheduler", "naive") as "naive" | "fixed";
  const nUsers = Number(arg("users", "10000"));
  const users = buildUsers(nUsers);
  console.log(report(run(users, scheduler), scheduler, nUsers));
}
