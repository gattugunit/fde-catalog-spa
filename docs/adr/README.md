# Architecture Decision Records

Short records of decisions that shape the codebase: the context, what was
decided, and what it costs. New decisions get the next number; a reversed
decision is marked "Superseded by" rather than deleted.

| #                                            | Decision                                                   | Status   |
| -------------------------------------------- | ---------------------------------------------------------- | -------- |
| [0001](0001-nextjs-app-router.md)            | Next.js App Router with mostly static rendering            | Accepted |
| [0002](0002-feature-folders-and-layers.md)   | Feature folders with UI / hooks / services / client layers | Accepted |
| [0003](0003-server-state-vs-client-state.md) | TanStack Query for server state, Zustand for client state  | Accepted |
| [0004](0004-zod-contracts.md)                | Zod schemas as the single API contract                     | Accepted |
| [0005](0005-auth-tokens.md)                  | Short-lived access token + httpOnly refresh cookie         | Accepted |
| [0006](0006-mock-backend.md)                 | Mock backend in Route Handlers, MSW in tests               | Accepted |
| [0007](0007-testing-strategy.md)             | Testing pyramid: Vitest + RTL + MSW, Playwright, axe       | Accepted |
