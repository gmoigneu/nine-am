/**
 * Deterministic user population. The RNG is a Park-Miller LCG implemented
 * identically in Python and Node (48271 * state stays below 2^47, exact in
 * JS doubles). Same seed, same draw order, same users - which is why both
 * languages report the same verdict.
 */

import { BASE_MS, offsetAt } from "./tzdb";

export const SEED = 20260329;
export const APP_OPEN_DAILY_P = 0.35;
const SIGNUP_INSTANT = (Date.UTC(2025, 11, 15, 12) - BASE_MS) / 60_000;

export const ZONES: Array<[string, number]> = [
  ["Europe/Berlin", 20],
  ["Europe/Paris", 16],
  ["Europe/London", 14],
  ["Europe/Madrid", 8],
  ["Europe/Warsaw", 6],
  ["America/New_York", 8],
  ["America/Chicago", 4],
  ["America/Los_Angeles", 6],
  ["Asia/Tokyo", 6],
  ["Asia/Kolkata", 4],
  ["Australia/Sydney", 5],
  ["Pacific/Auckland", 3],
];

// Digest-time preference, minutes after local midnight. The 02:30 crowd
// exists so the nonexistent/ambiguous wall-time cases are real.
export const PREFS: Array<[number, number]> = [
  [540, 88], // 09:00
  [480, 6],  // 08:00
  [450, 4],  // 07:30
  [150, 2],  // 02:30
];

export class Rng {
  static readonly M = 0x7fffffff; // 2^31 - 1
  private state: number;

  constructor(seed: number) {
    this.state = seed % Rng.M || 1;
  }

  private next(): number {
    this.state = (this.state * 48271) % Rng.M;
    return this.state;
  }

  float(): number {
    return this.next() / Rng.M;
  }

  int(n: number): number {
    return this.next() % n;
  }
}

function weighted<T>(pairs: Array<[T, number]>, r: number): T {
  const total = pairs.reduce((acc, [, w]) => acc + w, 0);
  const x = r * total;
  let acc = 0;
  for (const [value, weight] of pairs) {
    acc += weight;
    if (x < acc) return value;
  }
  return pairs[pairs.length - 1][0];
}

export interface User {
  id: number;
  zone: string;
  pref: number; // minutes after local midnight
  signupOffset: number; // UTC offset in minutes, captured once at signup (the sin)
  opens: number[]; // app-open instants, minutes since BASE, ascending
}

export function buildUsers(n: number, days = 365, seed = SEED): User[] {
  const rng = new Rng(seed);
  const users: User[] = [];
  for (let i = 0; i < n; i++) {
    const zone = weighted(ZONES, rng.float());
    const pref = weighted(PREFS, rng.float());
    const opens: number[] = [];
    for (let day = 0; day < days; day++) {
      if (rng.float() < APP_OPEN_DAILY_P) {
        opens.push(day * 1440 + rng.int(1440));
      }
    }
    users.push({ id: i, zone, pref, signupOffset: offsetAt(zone, SIGNUP_INSTANT), opens });
  }
  return users;
}
