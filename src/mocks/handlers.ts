// src/mocks/handlers.ts
// MSW handlers used by Vitest (via src/test/mswServer.ts). They mirror the
// Next.js Route Handlers in src/app/api/** and share their building blocks
// (contracts, mock data, auth check, error helper), so tests and the running
// app always agree on what the API returns.
import { http, HttpResponse, delay } from "msw";
import {
  CreateOrderRequestSchema,
  LoginRequestSchema,
  OrderPatchSchema,
  OrderQuerySchema,
} from "@/api/contracts";
import {
  MOCK_USER,
  PRODUCTS,
  cancelOrder,
  checkCredentials,
  createOrder,
  queryOrders,
} from "@/data/catalog";
import { requireAuth } from "@/lib/apiAuth";
import { apiError, readJson, validationError } from "@/lib/apiResponse";
import { issueAccessToken } from "@/lib/tokens";

export const handlers = [
  http.get("*/api/products", async () => {
    await delay(300); // Lets tests observe the loading state
    return HttpResponse.json(PRODUCTS);
  }),

  http.get("*/api/products/:id", async ({ params }) => {
    await delay(200);
    const product = PRODUCTS.find((p) => p.id === params.id);
    if (!product) return apiError(404, "not_found", "Product not found");
    return HttpResponse.json(product);
  }),

  http.post("*/api/auth/login", async ({ request }) => {
    await delay(250);
    const parsed = LoginRequestSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return validationError("Invalid sign-in details", parsed.error);
    }
    if (!checkCredentials(parsed.data.email, parsed.data.password)) {
      return apiError(
        401,
        "invalid_credentials",
        "Incorrect email or password",
      );
    }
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
    const denied = requireAuth(request);
    if (denied) return denied;
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const parsed = OrderQuerySchema.safeParse(params);
    if (!parsed.success) return validationError("Invalid query", parsed.error);
    return HttpResponse.json(queryOrders(parsed.data));
  }),

  http.post("*/api/orders", async ({ request }) => {
    await delay(400);
    const denied = requireAuth(request);
    if (denied) return denied;
    const parsed = CreateOrderRequestSchema.safeParse(await readJson(request));
    if (!parsed.success) return validationError("Invalid order", parsed.error);
    return HttpResponse.json(createOrder(parsed.data), { status: 201 });
  }),

  http.patch("*/api/orders/:id", async ({ params, request }) => {
    await delay(300);
    const denied = requireAuth(request);
    if (denied) return denied;
    const parsed = OrderPatchSchema.safeParse(await readJson(request));
    if (!parsed.success) return validationError("Invalid update", parsed.error);
    const result = cancelOrder(String(params.id));
    if (!result.ok) {
      return apiError(
        result.status,
        result.status === 404 ? "not_found" : "conflict",
        result.message,
      );
    }
    return HttpResponse.json(result.order);
  }),
];
