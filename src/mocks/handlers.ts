// src/mocks/handlers.ts
// MSW handlers used by Vitest (via src/test/mswServer.ts). They mirror the
// Next.js Route Handlers in src/app/api/** and read the same data module, so
// tests and the running app always agree on what the API returns.
import { http, HttpResponse, delay } from "msw";
import { OrderQuerySchema, type Order } from "@/features/catalog/schemas";
import {
  MOCK_USER,
  PRODUCTS,
  cancelOrder,
  createOrder,
  queryOrders,
} from "@/data/catalog";

import { checkBearer, issueAccessToken } from "@/lib/tokens";

// Same checks and error bodies as src/lib/apiAuth.ts.
function authError(request: Request) {
  const result = checkBearer(request);
  if (result === "valid") return null;
  return HttpResponse.json(
    result === "expired"
      ? { message: "Access token expired", code: "token_expired" }
      : { message: "Unauthorized", code: "unauthorized" },
    { status: 401 },
  );
}

export const handlers = [
  http.get("*/api/products", async () => {
    await delay(300); // Lets tests observe the loading state
    return HttpResponse.json(PRODUCTS);
  }),

  http.get("*/api/products/:id", async ({ params }) => {
    await delay(200);
    const product = PRODUCTS.find((p) => p.id === params.id);
    if (!product) {
      return HttpResponse.json(
        { message: "Product not found" },
        { status: 404 },
      );
    }
    return HttpResponse.json(product);
  }),

  http.post("*/api/auth/login", async () => {
    await delay(250);
    return HttpResponse.json({ ...issueAccessToken(), user: MOCK_USER });
  }),

  // jsdom doesn't model httpOnly cookies reliably, so the test API treats the
  // refresh cookie as present. Tests for a failed refresh override this with
  // server.use(...). The cookie itself is exercised by the Playwright suite.
  http.post("*/api/auth/refresh", async () => {
    await delay(100);
    return HttpResponse.json(issueAccessToken());
  }),

  http.post("*/api/auth/logout", () => new HttpResponse(null, { status: 204 })),

  http.get("*/api/orders", async ({ request }) => {
    await delay(300);
    const denied = authError(request);
    if (denied) return denied;
    const params = Object.fromEntries(new URL(request.url).searchParams);
    return HttpResponse.json(queryOrders(OrderQuerySchema.parse(params)));
  }),

  http.post("*/api/orders", async ({ request }) => {
    await delay(400);
    const denied = authError(request);
    if (denied) return denied;
    const body = (await request.json()) as Pick<Order, "items" | "total">;
    return HttpResponse.json(createOrder(body), { status: 201 });
  }),

  http.patch("*/api/orders/:id", async ({ params, request }) => {
    await delay(300);
    const denied = authError(request);
    if (denied) return denied;
    const result = cancelOrder(String(params.id));
    return result.ok
      ? HttpResponse.json(result.order)
      : HttpResponse.json(
          { message: result.message },
          { status: result.status },
        );
  }),
];
