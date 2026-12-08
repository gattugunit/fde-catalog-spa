# Architecture

## Layers

Each layer only talks to the one below it. A component never calls `fetch` or
Axios, and a service never touches React.

```
 app/ (routes)          Next.js file-based routing: page shells, metadata,
   │                    route guards, error/loading boundaries
   ▼
 features/<name>/       Screens and their components (UI only)
   │  hooks/            React Query hooks: caching, loading/error state,
   │                    optimistic updates
   │  store/            Client state (Zustand), e.g. the cart
   ▼
 services/              Plain async functions, one per endpoint. Validate
   │                    every response against its contract
   ▼
 api/client.ts          Axios instance: base URL, auth header, token
   │                    refresh + retry, error normalisation (ApiError)
   ▼
 api/contracts/         Zod schemas = the API contract. Types are inferred
                        from them; docs/api/openapi.json is generated from them
```

Server Components (home and product pages) are the one exception: they run
on the server and read data through `server/catalog.ts`, which calls the
backend directly when `API_BASE_URL` is set, or the mock database otherwise.

Shared building blocks live outside features: `components/ui` (TextField,
ConfirmDialog, Toaster, Skeleton, ErrorState, Portal, SiteHeader), `hooks`
(useDebounce, useLocalStorage), `config/env.ts` (validated environment) and
`lib` (server helpers for the mock API).

## Folder structure

```
src/
  app/                  Routes. (shop)/ shares the header layout; api/ is the mock backend
  features/
    auth/               AuthContext, LoginPage, ProtectedRoute
    cart/               CartPage, store/useCartStore
    catalog/            CatalogPage, components/, hooks/useProductsQuery
    checkout/           CheckoutPage, checkoutSchema (form rules)
    orders/             OrdersPage, hooks/useOrders
    perf/               Virtualised list demo
  services/             products / orders / auth services
  api/                  client.ts, contracts/
  server/               Server-side data access for Server Components
  config/env.ts         Typed environment variables
  components/ui/        Reusable UI
  hooks/                Reusable hooks
  lib/                  Mock API helpers: tokens, auth guard, error responses
  mocks/                db.ts (mock database), handlers.ts (MSW, tests only)
  test/                 Vitest setup and helpers
e2e/                    Playwright journeys + axe accessibility scans
docs/                   This file, ADRs, OpenAPI contract, integration guide
```

A feature can import from shared folders and from another feature's public
pieces (for example checkout uses the cart store), never the other way round
from shared code into a feature.

## State: who owns what

| State                          | Owner                                    | Why                                                            |
| ------------------------------ | ---------------------------------------- | -------------------------------------------------------------- |
| Products, orders (server data) | TanStack Query cache                     | Caching, refetching, loading/error flags, optimistic updates   |
| Cart                           | Zustand store, persisted to localStorage | Belongs to the browser; survives reloads; no server round trip |
| Session (access token + user)  | AuthContext, saved in localStorage       | Needed app-wide, changes rarely                                |
| Refresh token                  | httpOnly cookie                          | JavaScript must never be able to read it                       |
| Forms                          | React Hook Form                          | Field state stays local to the form                            |
| Filters, sort, page, dialogs   | `useState` in the page                   | Local UI state; nothing else needs it                          |
| Notifications                  | Toast store (Zustand)                    | Raised from anywhere, including mutation callbacks             |

## Main data flows

**Page load (catalog).** The Server Component reads products at build time and
renders HTML. The client hook `useProductsQuery(initialProducts)` starts with
that data in its cache: no spinner and no second request.

**Placing an order.** CheckoutPage validates the form (Zod via React Hook
Form) → `useCreateOrderMutation` → `ordersService.create` (with an
Idempotency-Key) → `apiClient` adds the Bearer token → on success the orders
cache is invalidated, the cart is cleared and a toast is shown.

**Expired token.** Any request gets `401 token_expired` → the interceptor
calls `/auth/refresh` once (shared by every request that failed together),
saves the new token and replays the request. If refresh fails the user is
signed out and route guards send them to `/login?from=...`.

**Errors.** Every failure reaches the UI as an `ApiError` with `status`, a
`code` (from the API's error contract, or `network_error`, `timeout`,
`invalid_response`) and a user-facing `message`. Pages show `ErrorState` with
Try again; unexpected render errors are caught by `app/(shop)/error.tsx`.

## Decisions

See [docs/adr](adr) for the reasoning behind the main choices.
