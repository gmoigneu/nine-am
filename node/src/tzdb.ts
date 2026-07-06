/**
 * Timezone offset timelines, probed once per zone from the IANA database
 * (via Intl). Mirrors python/nineam/tzdb.py exactly: all simulation time is
 * integer minutes since 2026-01-01T00:00Z, so both languages produce
 * identical numbers from the same seed.
 */

export const BASE_MS = Date.UTC(2026, 0, 1);

export const minuteToMs = (minute: number): number => BASE_MS + minute * 60_000;

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(zone: string): Intl.DateTimeFormat {
  let fmt = formatters.get(zone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" });
    formatters.set(zone, fmt);
  }
  return fmt;
}

function offsetMinAt(zone: string, ms: number): number {
  const name = formatter(zone)
    .formatToParts(ms)
    .find((p) => p.type === "timeZoneName")!.value; // "GMT+05:30", "GMT-07:00", "GMT"
  const m = name.match(/GMT([+-])(\d{2}):(\d{2})/);
  if (!m) return 0;
  const sign = m[1] === "-" ? -1 : 1;
  return sign * (Number(m[2]) * 60 + Number(m[3]));
}

const timelines = new Map<string, Array<[number, number]>>();

/** Sorted [startMinute, offsetMinutes] pairs covering Dec 2025 - Feb 2027. */
export function timeline(zone: string): Array<[number, number]> {
  let points = timelines.get(zone);
  if (points) return points;

  const start = (Date.UTC(2025, 11, 1) - BASE_MS) / 60_000;
  const end = (Date.UTC(2027, 1, 1) - BASE_MS) / 60_000;
  points = [[start, offsetMinAt(zone, minuteToMs(start))]];
  let [prevMinute, prevOffset] = points[0];
  for (let probe = start + 60; probe <= end; probe += 60) {
    const offset = offsetMinAt(zone, minuteToMs(probe));
    if (offset !== prevOffset) {
      let lo = prevMinute;
      let hi = probe; // refine the transition to the minute
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (offsetMinAt(zone, minuteToMs(mid)) === prevOffset) lo = mid;
        else hi = mid;
      }
      points.push([hi, offset]);
      prevOffset = offset;
    }
    prevMinute = probe;
  }
  timelines.set(zone, points);
  return points;
}

export function offsetAt(zone: string, minute: number): number {
  const points = timeline(zone);
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (points[mid][0] <= minute) lo = mid;
    else hi = mid - 1;
  }
  return points[lo][1];
}
