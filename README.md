# nine-am

**On March 29, 2026, 5,586 of 10,000 digests arrived an hour late. 108 never
arrived. Every test was green - and had been for 127 days.**

Companion repo for *Development in an Agentic World* (WeAreDevelopers 2026).
One silent DST bug, implemented twice - Python and Node - with the
verification harness that catches it. Both implementations share a
deterministic RNG and seed, so they simulate the same 10,000 users and report
the same verdict.

## The story

An agent shipped "send the daily digest at 9am, user-local time" in November.
Three sins, each invisible in a January test run:

1. It stored each user's **UTC offset** (an integer captured at signup)
   instead of their IANA timezone.
2. The mobile app "helpfully" **refreshed that offset on app-open** - so
   after a DST switch, the lateness silently self-healed over a week as users
   happened to open the app. Nobody filed a bug.
3. It matched the wall clock by **string equality**, because 09:00 obviously
   happens exactly once per day. DST breaks that in both directions: forward
   jumps skip minutes (digest never sent), backward jumps replay them
   (digest sent twice).

The unit suite tests each function in isolation on January dates. All green.
The validation suite simulates the whole of 2026 and grades what actually
arrives in each user's **true** local time. That is where the bug lives:
verification passed, validation failed.

## Run it

Requires Python ≥ 3.12 and Node ≥ 20.

```console
$ make setup            # venv + pip deps, npm install
$ make unit             # the suite the agent shipped: green, both languages
$ make simulate         # the year 2026 as it actually happened (the cliff table)
$ make validate-naive   # the Bet's Signal vs the shipped code: RED
$ make validate         # the same Signal vs the fixed scheduler: GREEN
$ make gate             # ADR-0004 lint gate vs the original sin: RED, on purpose
$ make verify           # definition of done (AGENTS.md): everything green
```

Each target also works per language: `make -C python simulate`,
`make -C node simulate`.

## The layout

| Path | What it is |
|---|---|
| `python/nineam/naive.py`, `node/src/naive.ts` | The shipped scheduler. Preserved as a museum exhibit; the gates point at it. |
| `python/nineam/fixed.py`, `node/src/fixed.ts` | The fix: IANA zones via `zoneinfo` / `Temporal`, one screen each. |
| `*/tests/unit` | The January suite. Green on the naive code - that's the point. |
| `*/tests/validation` | The year-long sweep + property-based resolution checks (Hypothesis / fast-check). Red on naive, green on fixed. |
| `docs/adr/` | The decision ledger: incident → decision (0002) → contract (0003) → enforcement (0004). Append-only. |
| `AGENTS.md` | Judgment boundaries for agents working in this repo. |

## Why it exists

The talk's argument in one repo: **verification** ("did we build it right?")
is the machine's job - but only *validation* ("did we build the right
thing?") catches a scheduler that is perfectly correct on 363 days a year.
The harness here is the deliverable: a validation suite derived from the
Bet's success signal, property tests for the two days a year everyone
forgets, and lint gates that turn the postmortem into a permanent build
failure - the ratchet, made literal.
