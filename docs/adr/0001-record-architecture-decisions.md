# 0001. Record architecture decisions

Date: 2026-02-10
Status: Accepted

## Context

Decisions about this system live in Slack threads and people's heads. Agents
(and new humans) keep re-litigating settled questions or quietly reversing
them, because the *why* is nowhere the code review can see it.

## Decision

We record every architecturally significant decision as a numbered, one-screen
ADR in `docs/adr/` (Michael Nygard's format: Context, Decision, Consequences).
Records are append-only: a decision is never edited, it is superseded by a new
record that links back.

## Consequences

- Agents read this directory before proposing changes; it is part of their
  context, alongside AGENTS.md.
- Postmortems end with an ADR, not just an action item (see 0002-0004).
- One screen, or it doesn't get read.
