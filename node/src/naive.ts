/**
 * The scheduler the agent shipped in November. Every test was green.
 *
 * Three sins, each invisible in a January test run:
 *
 *   1. It stores the user's UTC offset - an integer captured at signup -
 *      instead of their IANA timezone. Offsets go stale twice a year.
 *   2. The mobile app "helpfully" refreshes that stored offset whenever the
 *      user opens it. So after a DST switch, lateness silently self-heals
 *      over the following week as users happen to open the app. Nobody
 *      files a bug.
 *   3. It matches the wall clock by string equality, because 09:00 obviously
 *      happens exactly once per day. DST breaks that assumption in both
 *      directions: a forward jump skips wall-clock minutes (digest never
 *      sent), a backward jump replays them (digest sent twice).
 *
 * `npm run gate` runs the no-wall-clock ESLint rule on this file.
 * It does not go well.
 */

export function localNow(utcNow: Date, offsetMinutes: number): Date {
  // A Date pretending to be "local time": epoch math instead of a timezone.
  return new Date(utcNow.getTime() + offsetMinutes * 60_000);
}

export function isSendMinute(local: Date, pref: string): boolean {
  return local.toISOString().slice(11, 16) === pref;
}

/** Timestamp for the delivery log. */
export function stamp(): string {
  return new Date().toISOString(); // exactly what `npm run gate` exists to catch
}

/**
 * Every minute in [start, end) where the *computed* local wall clock reads
 * `pref`. Event-accelerated equivalent of polling isSendMinute() every
 * minute; the simulation uses it so a 50k-user year runs in seconds.
 * Times are integer minutes since 2026-01-01T00:00Z.
 */
export function sendsInSegment(start: number, end: number, offset: number, pref: number): number[] {
  const mod = (a: number, m: number) => ((a % m) + m) % m;
  const first = start + mod(pref - (start + offset), 1440);
  const sends: number[] = [];
  for (let t = first; t < end; t += 1440) sends.push(t);
  return sends;
}
