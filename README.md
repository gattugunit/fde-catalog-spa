# FDE Catalog (Next.js)

A product catalog, cart, checkout and order history built for the FDE training programme:
Week 3 "Product Catalog SPA", migrated to Next.js App Router for Week 4 "Catalog on Next.js".

|              |                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| Framework    | Next.js 16 App Router, React 19, TypeScript (strict)                                                    |
| Server state | TanStack Query, seeded from Server Components                                                           |
| Client state | Zustand (cart, persisted to localStorage)                                                               |
| Forms        | React Hook Form + Zod                                                                                   |
| API          | Next.js Route Handlers in `src/app/api` (mock data in `src/data/catalog.ts`)                            |
| Tests        | Vitest + React Testing Library + MSW, Playwright E2E                                                    |
| Quality      | ESLint (hooks, a11y, Next Core Web Vitals), Prettier, Husky + lint-staged, Conventional Commits         |
| CI           | GitHub Actions: lint + typecheck, unit tests with 80% coverage gate, E2E on the production build, build |

## Getting started

```bash
npm ci
npm run dev          # http://localhost:3000
```

| Script                               | What it does                             |
| ------------------------------------ | ---------------------------------------- |
| `npm run dev`                        | Next dev server                          |
| `npm run build` / `npm start`        | Production build / serve it              |
| `npm test`                           | Vitest once (`test:watch` to watch)      |
| `npm run test:coverage`              | Tests + coverage report, fails under 80% |
| `npm run test:e2e`                   | Playwright (starts the app itself)       |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript                      |

## How each route is rendered

| Route                            | Rendering                                                   | Why                                                                                                                                                    |
| -------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`                              | Static (built once)                                         | Server Component reads products at build time and seeds the client catalog's query cache, so there is no loading spinner and no duplicate request      |
| `/products/[id]`                 | **SSG + ISR** (`generateStaticParams`, `revalidate = 3600`) | One HTML page per product at build time, refreshed hourly. Fully a Server Component except the Add to Cart button. Per-page `generateMetadata` for SEO |
| `/cart`, `/checkout`             | Static shell + Client Components                            | Depend on the user's cart in the browser                                                                                                               |
| `/orders`                        | Static shell + client guard                                 | Session token is in localStorage, so the guard runs after hydration                                                                                    |
| `/login`                         | Static shell, `useSearchParams` inside `<Suspense>`         | Reads `?from=`, validated against open redirects                                                                                                       |
| `/api/products`                  | Static Route Handler                                        | Product list never changes per request                                                                                                                 |
| `/api/orders`, `/api/auth/login` | Dynamic Route Handlers                                      | Per-request data; orders require a Bearer token and validate input with Zod                                                                            |

## Project structure

```
src/
  app/                  Next.js routes (file-based routing)
    layout.tsx          Root layout: <html>, font, metadata, <Providers>
    providers.tsx       Client providers: QueryClient, Auth, cart rehydration
    (shop)/             Route group sharing the store header layout
    login/              Outside the group: no header
    api/                Route Handlers (the mock backend)
  features/             Feature folders: auth, cart, catalog, checkout, orders, perf
  data/catalog.ts       Mock data shared by Route Handlers, Server Components and MSW
  mocks/handlers.ts     MSW handlers for tests (mirror src/app/api)
  test/                 Vitest setup, next/navigation mock, render helper
e2e/                    Playwright specs
```

## Security notes

- Production responses send a Content-Security-Policy and related headers (`next.config.ts`).
- No `dangerouslySetInnerHTML`; React escapes all rendered text.
- The login redirect only accepts same-site paths (`safeRedirect`).
- The orders API re-validates request bodies with Zod on the server.
- Only `NEXT_PUBLIC_*` env vars reach the browser; `NEXT_PUBLIC_API_BASE_URL` optionally points the client at another API.

## Known limitations

- The mock orders store is in memory. On Vercel each serverless instance has its own copy, so a new order may be missing if a different instance serves the next request. A real deployment would use a database.
- The session token lives in localStorage for simplicity. An httpOnly cookie would be safer against XSS and would let the route guard move to `proxy.ts` (server-side, before any HTML is sent).
