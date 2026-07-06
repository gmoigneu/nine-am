# 0004. Naive wall-clock construction is a build failure

Date: 2026-03-31
Status: Accepted

## Context

ADR-0002 says *what* we decided; a document alone does not stop the next
person - or the next agent - from writing `datetime.utcnow()` or
`new Date()` in a hot path six months from now. Review comments don't scale
and agents don't read minds. The scar needs to become physics.

## Decision

Constructing naive datetimes or reading the wall clock without an explicit
IANA zone fails CI:

- **Python:** ruff's `DTZ` rules on every module (`make gate` demonstrates
  them against the preserved naive scheduler).
- **Node:** an ESLint `no-restricted-syntax` ban on zero-argument
  `new Date()`, `Date.now()`, and `getTimezoneOffset()`
  (`eslint.rules.mjs`).

The original naive scheduler is kept in the repo as a museum exhibit,
excluded from the default lint run so the build stays green, with `make
gate` pointing the rule at it to show the gate working.

## Consequences

- The March 29 class of bug is now unrepresentable in merged code: the
  feedback arrives at commit time, not in a March postmortem.
- Every exception must carry an inline suppression comment citing this ADR,
  which makes exceptions visible and reviewable.
- This is the ratchet: incident → decision (0002) → contract (0003) →
  enforcement (0004). Each line of the gate config is traceable to a scar.
