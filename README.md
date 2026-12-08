# FDE Store

A production-oriented storefront built for the FDE training programme: product
catalog, product pages, cart, checkout, order history with cancellation, and
authentication with token refresh. It runs today against a built-in mock API
and is structured to switch to the real backend next month by configuration
alone ([how](docs/backend-integration.md)).

**Live:** https://fde-catalog-spa.vercel.app (demo account: `mohit@fde.dev` / `fde-demo-2026`)

|              |                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Framework    | Next.js 16 App Router, React 19, TypeScript (strict)                                                                     |
| Server state | TanStack Query, seeded from Server Components                                                                            |
| Client state | Zustand (cart persisted to localStorage, toasts)                                                                         |
| Forms        | React Hook Form + Zod                                                                                                    |
| API layer    | Zod contracts → services → Axios client (auth, refresh, error normalisation)                                             |
| Mock backend | Next.js Route Handlers (`src/app/api`); MSW in unit tests                                                                |
| Tests        | Vitest + React Testing Library + MSW, Playwright E2E, axe-core (WCAG 2.2 AA)                                             |
| Quality      | ESLint (hooks, jsx-a11y, Next Core Web Vitals), Prettier, Husky + lint-staged, Conventional Commits                      |
| CI/CD        | GitHub Actions (lint, typecheck, tests with 80% coverage gate, E2E on a production build, build); Vercel previews per PR |

## Getting started

Requires Node.js 22 or later.

```bash
npm ci
npm run dev          # http://localhost:3000
```

Sign in with `mohit@fde.dev` / `fde-demo-2026`.

| Script                               | What it does                                              |
| ------------------------------------ | --------------------------------------------------------- |
| `npm run dev`                        | Dev server (loads `.env.development`)                     |
| `npm run build` / `npm start`        | Production build / serve it (loads `.env.production`)     |
| `npm test`                           | Unit and integration tests once (`test:watch` to watch)   |
| `npm run test:coverage`              | Tests + coverage report; fails under 80%                  |
| `npm run test:e2e`                   | Playwright journeys and axe scans (starts the app itself) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript                                       |
| `npm run format`                     | Prettier                                                  |
| `npm run openapi`                    | Regenerate `docs/api/openapi.json` from the contracts     |
| `npm run analyze`                    | Interactive bundle analysis (`next analyze`)              |

## Environments

Configuration is validated at startup by [`src/config/env.ts`](src/config/env.ts);
a bad value stops the app with a clear message.

| File               | Loaded by                         | Committed                                  |
| ------------------ | --------------------------------- | ------------------------------------------ |
| `.env.development` | `next dev`                        | Yes (no secrets)                           |
| `.env.production`  | `next build`, `next start`        | Yes (no secrets)                           |
| `.env.local`       | everything, overrides the above   | **No**, for secrets and personal overrides |
| `.env.example`     | nothing; documents every variable | Yes                                        |

| Variable                        | Default           | Purpose                                              |
| ------------------------------- | ----------------- | ---------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL`      | `/api`            | Where the browser sends API requests                 |
| `NEXT_PUBLIC_APP_ENV`           | `development`     | `development`, `test`, `preview` or `production`     |
| `API_BASE_URL`                  | empty (mock data) | Where Server Components and the build read data from |
| `AUTH_ACCESS_TOKEN_TTL_SECONDS` | `300` (60 in dev) | Lifetime of mock access tokens                       |

On Vercel, set per-environment values in the project settings; they override
the committed files.

## Architecture

The full picture, with data flows and state ownership, is in
[docs/architecture.md](docs/architecture.md); the reasoning behind each choice is
in the [decision records](docs/adr).

```
app/ (routes, guards, error/loading boundaries)
  └─ features/<name>/ (screens + components) ── hooks/ (React Query) ── store/ (Zustand)
        └─ services/ (one typed function per endpoint, validates responses)
              └─ api/client.ts (base URL, Bearer token, refresh + retry, ApiError)
                    └─ api/contracts/ (Zod schemas → types + OpenAPI)
```

- **Feature folders.** `auth`, `cart`, `catalog`, `checkout`, `orders`, each
  with the same shape. Shared UI (`TextField`, `ConfirmDialog`, `Toaster`,
  `Skeleton`, `ErrorState`) lives in `src/components/ui`.
- **Contracts first.** Every request and response is a Zod schema in
  [`src/api/contracts`](src/api/contracts). Services validate responses
  against them, Route Handlers validate requests, and
  [`docs/api/openapi.json`](docs/api/openapi.json) is generated from them for
  the backend team (a test fails if it's stale).
- **One error type.** Every failure (HTTP error, no network, timeout, a
  response that breaks the contract) reaches the UI as an `ApiError` with
  `status`, `code` and a user-facing `message`.
- **Auth.** 5-minute access token sent as a Bearer header; refresh token in an
  `HttpOnly; SameSite=Strict` cookie, rotated on use; the client refreshes once
  for all concurrent 401s and replays the requests. `/orders` and `/checkout`
  are protected routes.

### How each route is rendered

| Route                  | Rendering                                       | Why                                                                                                            |
| ---------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `/`                    | Static (built once)                             | Server Component reads products and seeds the client query cache: no spinner, no duplicate request             |
| `/products/[id]`       | **SSG + ISR** (`revalidate = 3600`)             | One HTML page per product, refreshed hourly; per-page metadata for SEO; only Add to Cart is a Client Component |
| `/cart`                | Static shell + Client Components                | Depends on the cart in the browser                                                                             |
| `/checkout`, `/orders` | Static shell + client route guard               | The session lives in the browser (see [ADR 0005](docs/adr/0005-auth-tokens.md))                                |
| `/login`               | Static shell, `useSearchParams` in `<Suspense>` | Reads `?from=`, validated against open redirects                                                               |
| `/api/**`              | Route Handlers                                  | The mock backend: products, auth (login/refresh/logout), orders (list/create/cancel)                           |

### UI states and accessibility

Every data view handles loading (skeletons announced to screen readers),
error (message + Try again), empty and success states. Forms validate inline
with linked error messages. The cancel dialog traps focus and returns it;
toasts use polite/assertive live regions. Layouts are responsive from mobile
up. axe-core finds no WCAG 2.2 AA violations on any page or state.

### Performance

- Static HTML for catalog and product pages, served from the CDN.
- Code split per route by Next.js; the cancel dialog is loaded on demand
  (preloaded on hover/focus); React Query Devtools only in development.
- `next/image` with responsive sizes, preloading for above-the-fold images,
  `next/font` self-hosted.
- Zustand selectors and memoised table columns keep re-renders to the
  components that changed; search is debounced; long lists are virtualised
  (`/perf-demo`).

## Dependencies

| Package                                  | Why                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------- |
| `next`, `react`, `react-dom`             | Framework and rendering                                             |
| `@tanstack/react-query`                  | Server state: caching, refetching, mutations                        |
| `zustand`                                | Small client-state stores (cart, toasts)                            |
| `axios`                                  | HTTP client with interceptors (auth header, refresh, errors)        |
| `zod`                                    | Runtime validation and the API contract; types are inferred from it |
| `react-hook-form`, `@hookform/resolvers` | Forms with Zod validation                                           |
| `@tanstack/react-table`                  | Headless table for orders (server-side paging/sorting)              |
| `@tanstack/react-virtual`                | List virtualisation                                                 |
| `lucide-react`                           | Icons (tree-shaken per icon)                                        |

Dev tooling: TypeScript, ESLint, Prettier, Tailwind CSS 4, Vitest, Testing
Library, MSW, Playwright, axe-core, Husky, lint-staged. Dependabot opens
weekly update PRs.

## Testing

```bash
npm run test:coverage                  # unit + integration, 80% gate
npm run test:e2e                       # journeys + accessibility, local app
PLAYWRIGHT_BASE_URL=https://... npm run test:e2e   # against a deployment
```

See [ADR 0007](docs/adr/0007-testing-strategy.md) for what each level covers.

## Development workflow

- Branch from `main` (`feat/...`, `fix/...`), open a PR; the template has the
  review checklist. CI must pass, and Vercel posts a preview URL.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org);
  pre-commit hooks lint and format staged files.

## Security notes

- Production responses send a Content-Security-Policy (the API origin is
  added automatically when it's external) plus `nosniff`, `Referrer-Policy`
  and `Permissions-Policy`.
- The refresh token is never readable by JavaScript.
- No `dangerouslySetInnerHTML`; the login redirect only accepts same-site paths.
- The API validates every body and query string on the server.
- Only `NEXT_PUBLIC_*` variables reach the browser; secrets belong in
  `.env.local` or the hosting dashboard.

## Known limitations

- The mock order store is in memory; on Vercel each serverless instance has
  its own copy. The real backend replaces it.
- Mock tokens aren't signed; the real backend should issue signed JWTs and
  store refresh tokens so they can be revoked.
- The access token is saved in localStorage so reloads stay signed in, and
  route guards therefore run in the browser. See ADR 0005 for the next step.
