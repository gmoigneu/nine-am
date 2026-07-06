/**
 * Property-based check on the fixed scheduler's wall-time resolution.
 *
 * fast-check sweeps arbitrary (zone, day, preference) combinations -
 * including the nonexistent and ambiguous wall times around every DST
 * transition - and asserts the ADR-0003 contract holds for all of them.
 */

import fc from "fast-check";
import { it } from "vitest";

import { sendInstant } from "../../src/fixed";
import { offsetAt } from "../../src/tzdb";
import { ZONES } from "../../src/users";

it("resolution contract holds for arbitrary zone/day/preference", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(...ZONES.map(([zone]) => zone)),
      fc.integer({ min: 1, max: 363 }),
      fc.integer({ min: 0, max: 1439 }),
      (zone, day, pref) => {
        const [utcMinute, wall] = sendInstant(zone, day, pref);

        // The UTC instant really does read `wall` on the user's true local clock.
        const trueWallAbs = utcMinute + offsetAt(zone, utcMinute);
        if (((trueWallAbs % 1440) + 1440) % 1440 !== wall) return false;

        // Never earlier than asked; shifts stay within the largest DST gap.
        return ((wall - pref) % 1440 + 1440) % 1440 <= 120;
      },
    ),
    { numRuns: 500 },
  );
});
