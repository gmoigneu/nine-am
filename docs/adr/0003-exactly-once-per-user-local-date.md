# 0003. Digest delivery is exactly-once per (user, local calendar date)

Date: 2026-03-30
Status: Accepted

## Context

DST breaks the assumption that every wall-clock minute happens exactly once
per day. On spring-forward day a 02:30 preference does not exist; on
fall-back day it happens twice. "Send at the user's preferred time" is
underspecified on two days of the year, and those two days are exactly when
the March 29 incident hit.

This is also the Bet's guardrail: the digest Bet's signal is return-visit
rate, and its risk envelope is "never double-send, never silently skip."

## Decision

The delivery contract, in true local time:

1. **Exactly one digest per (user, local calendar date).** The dedupe key is
   that pair, nothing else.
2. **Nonexistent wall times shift forward** past the gap (02:30 → 03:30 on
   spring-forward day).
3. **Ambiguous wall times take the first occurrence.**
4. **Late beats never**, up to a 3-hour catch-up window after the target
   instant; past that, skip the day - a stale digest reads as spam.

Python's PEP 495 `fold=0` and Temporal's `disambiguation: 'compatible'`
implement rules 2-3 natively; we lean on them rather than reimplementing.

## Consequences

- The contract is machine-checkable: the validation suite simulates a full
  calendar year across all zones and asserts it (tests/validation, both
  languages). This suite - not the unit suite - is what "done" means.
- Property-based tests sweep arbitrary (zone, date, preference) triples so
  the two days a year that matter cannot be forgotten again.
