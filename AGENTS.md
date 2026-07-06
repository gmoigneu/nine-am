# AGENTS.md

This repository demonstrates a silent DST bug in a digest scheduler, in
Python and Node, with the harness that catches it. Read `docs/adr/` before
proposing changes - the *why* lives there.

## Judgment boundaries

You may, without asking:

- Refactor `python/nineam/` and `node/src/` (except the museum exhibits).
- Add tests, tighten types, improve the simulation's reporting.

You may not, ever:

- **Edit an existing test to make it pass.** Fix the code, or state that the
  test is wrong and stop. A green suite you weakened is a lie with a
  checkmark.
- **Modify the museum exhibits** (`python/nineam/naive.py`,
  `node/src/naive.ts`). They are preserved incident evidence; the gates
  point at them.
- **Edit or delete anything in `docs/adr/`.** The ledger is append-only: to
  change a decision, add a new numbered record that supersedes the old one.
- **Construct naive datetimes or read the wall clock** without an explicit
  IANA zone (ADR-0004; `make gate` shows you what happens).
- **Persist a UTC offset anywhere** (ADR-0002).

## Definition of done

`make verify` (lint + typecheck + unit + validation, both languages) is
green, and you have shown its output. Work without that evidence does not
exist. Success is silent; failures are verbose.
