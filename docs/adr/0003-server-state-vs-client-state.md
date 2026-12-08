# 0003: TanStack Query for server state, Zustand for client state

**Status:** Accepted

## Context

Server data (products, orders) needs caching, deduplication, background
refetching, loading/error flags and optimistic updates. Client data (cart,
notifications) needs none of that, but must be shared across screens without
prop drilling and, for the cart, survive reloads.

## Decision

- TanStack Query owns all server data. Query keys are hierarchical
  (`["orders", "list", query]`) so one invalidation refreshes every page.
- Zustand owns app-wide client state (cart with `persist`, toasts).
  Components subscribe with selectors so they re-render only for their slice.
- React Context only for auth, which changes rarely.
- Everything else stays local (`useState`, React Hook Form).

## Consequences

- No server data is ever copied into a global store, so it can't go stale.
- Two libraries to learn, each small and focused.
