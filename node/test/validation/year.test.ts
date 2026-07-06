/**
 * The validation suite: the Bet's Signal, executed.
 *
 * Bet signal (docs/adr/0003): every user receives exactly one digest per
 * local calendar date, within 5 minutes of their preference (gap days may
 * shift forward per documented policy). We simulate the whole of 2026 and
 * grade what actually arrives, in the user's true local time.
 *
 *     SCHEDULER=fixed vitest run test/validation   -> green
 *     SCHEDULER=naive vitest run test/validation   -> the March 29 postmortem, early
 *
 * The naive scheduler passes every unit test and fails every test here.
 */

import { describe, expect, it } from "vitest";

import { run, verdict } from "../../src/simulate";
import { buildUsers } from "../../src/users";

const SCHEDULER = (process.env.SCHEDULER ?? "fixed") as "naive" | "fixed";
const v = verdict(run(buildUsers(400), SCHEDULER));

describe(`a year of digests (scheduler: ${SCHEDULER})`, () => {
  it("no user misses a day", () => {
    expect(v.never, `${v.never} user-days never received their digest`).toBe(0);
  });

  it("no user gets a duplicate", () => {
    expect(v.double, `${v.double} user-days received the digest twice`).toBe(0);
  });

  it("every digest is on time", () => {
    expect(v.late, `${v.late} digests arrived late (true local time)`).toBe(0);
    expect(v.early, `${v.early} digests arrived early (true local time)`).toBe(0);
  });
});
