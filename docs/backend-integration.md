# Connecting the real backend

The frontend already talks to its API over HTTP using the contract in
[`docs/api/openapi.json`](api/openapi.json). Connecting a real backend is
configuration plus a short checklist, not a rewrite.

## 1. Build the backend to the contract

A backend that implements this contract exists:
[fde-catalog-api](https://github.com/gattugunit/fde-catalog-api) (Express 5).
Run it on port 4000 and set both variables below to
`http://localhost:4000/v1`; the full Playwright suite passes against it.

Implement the endpoints in `docs/api/openapi.json`. The parts most often
missed:

- Every error response is `{ "message": string, "code": string, "issues"?: any }`
  with the codes listed in `src/api/contracts/error.ts`. The UI shows
  `message`; the token refresh logic relies on `code: "token_expired"`.
- `POST /orders` must honour the `Idempotency-Key` header: a repeated key
  returns the original order.
- `GET /orders` supports `page`, `pageSize`, `q`, `sort`, `dir` and returns
  `{ items, page, pageSize, total }`.
- Login sets the refresh token as an `HttpOnly; Secure; SameSite` cookie;
  `/auth/refresh` rotates it; `/auth/logout` clears it.

## 2. Point the frontend at it

| Variable                   | Set to                       | Effect                                                |
| -------------------------- | ---------------------------- | ----------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | `https://api.example.com/v1` | Browser requests go to the backend                    |
| `API_BASE_URL`             | `https://api.example.com/v1` | Server Components and the build read from the backend |

Set them in `.env.local` for local work, or in the Vercel project settings
(per environment) for deployments. Values are validated at startup by
`src/config/env.ts`.

## 3. Cross-origin setup (if the API is on another domain)

- CORS: allow the frontend's origin, `credentials: true`, the
  `Authorization` and `Idempotency-Key` headers, and the `PATCH` method.
- Cookies: the refresh cookie is set by the backend's domain. With different
  sites (not just subdomains) it needs `SameSite=None; Secure`.
- CSP: nothing to do. `next.config.ts` adds the origin of
  `NEXT_PUBLIC_API_BASE_URL` to `connect-src` automatically.

## 4. Remove the mock backend

Once the backend is live everywhere, delete `src/app/api`, `src/lib`
(tokens, auth guard, error helpers), and `src/mocks/db.ts`. Keep
`src/mocks/handlers.ts` for tests, or point them at a shared fixture set.

## 5. Verify

```bash
npm run test:coverage   # contract-validated services, error handling
PLAYWRIGHT_BASE_URL=https://staging.example.com npm run test:e2e
```

Contract mismatches show up as `invalid_response` errors with the failing
fields logged to the console.
