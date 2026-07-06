/**
 * The unit suite that shipped with the naive scheduler. All green.
 *
 * Every date in this file is in January. That is the camouflage: each
 * function is correct in isolation on a quiet winter day. The bug lives in
 * the gap between these tests and a calendar year - which is exactly what
 * the validation suite (test/validation) exists to close.
 */

import { describe, expect, it } from "vitest";

import { sendInstant } from "../../src/fixed";
import { isSendMinute, localNow } from "../../src/naive";

const BERLIN_WINTER_OFFSET = 60; // what signup stored for a Berlin user in December

describe("the digest scheduler (as tested in January)", () => {
  it("sends the digest at nine local", () => {
    const utcNow = new Date(Date.UTC(2026, 0, 15, 8, 0));
    expect(isSendMinute(localNow(utcNow, BERLIN_WINTER_OFFSET), "09:00")).toBe(true);
  });

  it("does not send on any other minute", () => {
    const utcNow = new Date(Date.UTC(2026, 0, 15, 8, 1));
    expect(isSendMinute(localNow(utcNow, BERLIN_WINTER_OFFSET), "09:00")).toBe(false);
  });

  it("finds exactly one send minute per day", () => {
    const midnight = Date.UTC(2026, 0, 15);
    let hits = 0;
    for (let m = 0; m < 1440; m++) {
      const local = localNow(new Date(midnight + m * 60_000), BERLIN_WINTER_OFFSET);
      if (isSendMinute(local, "09:00")) hits++;
    }
    expect(hits).toBe(1); // "09:00 happens exactly once per day" ... in January
  });

  it("fixed scheduler agrees with naive in January", () => {
    const [utcMinute, wall] = sendInstant("Europe/Berlin", 14, 540); // 2026-01-15, 09:00
    expect(wall).toBe(540);
    expect(utcMinute).toBe((Date.UTC(2026, 0, 15, 8) - Date.UTC(2026, 0, 1)) / 60_000);
  });
});
