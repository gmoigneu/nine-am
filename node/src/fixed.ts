/**
 * The scheduler that survived March.
 *
 * One decision (ADR-0002): store IANA timezone identifiers, never offsets.
 * One contract (ADR-0003): exactly one digest per (user, local calendar
 * date); nonexistent wall times shift forward past the gap; ambiguous wall
 * times take the first occurrence.
 *
 * Temporal's `disambiguation: 'compatible'` gives both policies for free -
 * the same semantics as Python's PEP 495 fold=0 - which is the point: lean
 * on the platform's timezone machinery instead of reimplementing it.
 */

import { Temporal } from "@js-temporal/polyfill";

import { BASE_MS } from "./tzdb";

const BASE_DATE = Temporal.PlainDate.from("2026-01-01");
const cache = new Map<string, [number, number]>();

/**
 * [UTC send minute, actual local wall minutes] for one user-day. The wall
 * minutes equal `pref` on normal days and shift forward on gap days (a
 * 02:30 preference resolves to 03:30 on spring-forward day).
 */
export function sendInstant(zone: string, dayIndex: number, pref: number): [number, number] {
  const key = `${zone}:${dayIndex}:${pref}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const zdt = BASE_DATE.add({ days: dayIndex })
    .toPlainDateTime({ hour: Math.floor(pref / 60), minute: pref % 60 })
    .toZonedDateTime(zone, { disambiguation: "compatible" });

  const result: [number, number] = [
    Math.round((zdt.epochMilliseconds - BASE_MS) / 60_000),
    zdt.hour * 60 + zdt.minute,
  ];
  cache.set(key, result);
  return result;
}
