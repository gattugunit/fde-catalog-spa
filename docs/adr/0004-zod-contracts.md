# 0004: Zod schemas as the single API contract

**Status:** Accepted

## Context

The real backend arrives next month. TypeScript types alone vanish at
runtime: if the backend renames a field, the UI gets `undefined` far from
the cause. Hand-written API docs drift from the code.

## Decision

Define every request and response once, as Zod schemas in
`src/api/contracts`. Types are inferred from them. Services validate every
response with `parseResponse`; Route Handlers validate every request. The
OpenAPI document (`docs/api/openapi.json`) is generated from the same
schemas, and a test fails if it is out of date. Form rules reuse them where
the rules are the same (login).

## Consequences

- A contract mismatch fails at the boundary with `invalid_response`.
- The backend team gets an accurate, machine-readable spec.
- Validation costs a little CPU per response; negligible at this size.
