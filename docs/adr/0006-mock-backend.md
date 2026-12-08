# 0006: Mock backend in Route Handlers, MSW in tests

**Status:** Accepted

## Context

The frontend has to work end to end, and be deployable, before the backend
exists, without hard-coding mock data into components.

## Decision

- `src/app/api/**` Route Handlers implement the API contract over an
  in-memory database (`src/mocks/db.ts`). The app talks to them over real
  HTTP, exactly as it will talk to the backend.
- Vitest uses MSW handlers (`src/mocks/handlers.ts`) that share the same
  contracts, data and error helpers, so unit tests need no server.
- Switching to the real backend is configuration: `NEXT_PUBLIC_API_BASE_URL`
  (browser) and `API_BASE_URL` (server). See docs/backend-integration.md.

## Consequences

- The in-memory store is per serverless instance on Vercel: an order may be
  missing if another instance answers. Acceptable for a demo.
- The mock API has to be kept in line with the contract; the shared schemas
  and the OpenAPI test make that cheap.
