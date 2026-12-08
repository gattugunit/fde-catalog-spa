# 0002: Feature folders with UI / hooks / services / client layers

**Status:** Accepted

## Context

Grouping by file type (`components/`, `hooks/`, `api/`) scatters one feature
across the tree and makes features hard to change or delete. UI that calls
HTTP directly is hard to test and couples screens to transport details.

## Decision

Group code by feature (`features/catalog`, `features/orders`, ...), each with
the same shape: the page at the root, `components/`, `hooks/`, `store/` as
needed. Below the features, strict layers: hooks call `services/`, services
call `api/client.ts`, everything is typed by `api/contracts`. Shared UI,
hooks and config live outside features.

## Consequences

- A backend change touches the service (and contract), not components.
- Services are plain functions: easy to unit test and reusable outside React.
- Slightly more files than calling Axios inside hooks.
