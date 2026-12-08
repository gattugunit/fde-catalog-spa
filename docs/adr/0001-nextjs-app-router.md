# 0001: Next.js App Router with mostly static rendering

**Status:** Accepted

## Context

The app started as a Vite SPA (Week 3). Week 4 required Next.js. Product
pages benefit from SEO and fast first paint; the cart, checkout and orders
depend on per-user browser state.

## Decision

Use the App Router. Pages that are the same for everyone (catalog, product
pages) are Server Components rendered at build time (SSG), with ISR
(`revalidate = 3600`) to pick up changes. Per-user screens are static shells
with Client Components ("islands"). Route Handlers in `src/app/api` serve the
mock API.

## Consequences

- Product pages are served from the CDN as HTML, with per-page metadata.
- Anything that reads `window`/`localStorage` must handle hydration: the
  cart store rehydrates after mount, the session uses `useSyncExternalStore`.
- Route protection runs in the browser after hydration, because the session
  is not visible to the server (see 0005).
