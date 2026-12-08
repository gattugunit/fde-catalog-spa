# 0007: Testing pyramid

**Status:** Accepted

## Decision

- **Unit/integration (Vitest + React Testing Library + MSW):** components
  are rendered with real providers and a mocked network, and queried the way
  users find things (roles, labels). Covers states (loading, error, empty),
  forms, optimistic updates, token refresh and error normalisation.
  CI fails under 80% coverage.
- **End to end (Playwright):** the critical journeys against a production
  build in CI (sign in, browse, cart, checkout, orders, token refresh with a
  real cookie), and against any deployed URL via `PLAYWRIGHT_BASE_URL`.
- **Accessibility (axe-core in Playwright):** WCAG 2.2 AA scan of every page
  and interactive state, plus jsx-a11y lint rules while coding.
- **Contract:** a test keeps `docs/api/openapi.json` in line with the code.

## Consequences

Tests avoid implementation details, so refactors (like the move from Vite
to Next.js) keep them green. E2E runs serially against shared deployments
because the mock store is per instance (see 0006).
