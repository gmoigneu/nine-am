# 0002. Store IANA timezone identifiers, never UTC offsets

Date: 2026-03-30
Status: Accepted

## Context

The March 29 postmortem: the digest scheduler stored each user's UTC offset,
an integer captured at signup, and the mobile app refreshed it on app-open.
On EU spring-forward day, 5,586 of 10,000 digests arrived an hour late, 108
never arrived, and the damage silently self-healed over the following week as
users happened to open the app. No exception was thrown at any point. The
unit suite was green the entire time.

An offset is a *measurement* of a timezone at one instant. It goes stale
twice a year by design.

## Decision

User-facing times are stored as an IANA timezone identifier
(`Europe/Berlin`) plus a local wall-clock preference (`09:00`). Offsets are
never persisted. Conversion happens at the edge, through the platform's
timezone machinery: `zoneinfo` (Python), `Temporal` (Node).

## Consequences

- One-time migration: derive each user's zone; drop the offset column and
  the app's offset-refresh endpoint.
- Wall-clock conversion needs an explicit policy for nonexistent and
  ambiguous times → ADR-0003.
- "Don't hand-roll offset math" becomes enforceable → ADR-0004.
