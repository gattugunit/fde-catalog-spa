// src/mocks/handlers.ts
// MSW handlers used by Vitest (via src/test/mswServer.ts). They mirror the
// Next.js Route Handlers in src/app/api/** and read the same data module, so
// tests and the running app always agree on what the API returns.
import { http, HttpResponse, delay } from "msw";
import { OrderQuerySchema, type Order } from "@/features/catalog/schemas";
import {
  MOCK_TOKEN,
  MOCK_USER,
  PRODUCTS,
  cancelOrder,
  createOrder,
  queryOrders,
} from "@/data/catalog";

const isAuthorized = (request: Request) =>
  request.headers.get("Authorization")?.startsWith("Bearer ") ?? false;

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
    return HttpResponse.json({ token: MOCK_TOKEN, user: MOCK_USER });
  }),

  http.get("*/api/orders", async ({ request }) => {
    await delay(300);
    if (!isAuthorized(request)) {
      return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const params = Object.fromEntries(new URL(request.url).searchParams);
    return HttpResponse.json(queryOrders(OrderQuerySchema.parse(params)));
  }),

  http.post("*/api/orders", async ({ request }) => {
    await delay(400);
    if (!isAuthorized(request)) {
      return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const body = (await request.json()) as Pick<Order, "items" | "total">;
    return HttpResponse.json(createOrder(body), { status: 201 });
  }),

  http.patch("*/api/orders/:id", async ({ params, request }) => {
    await delay(300);
    if (!isAuthorized(request)) {
      return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const result = cancelOrder(String(params.id));
    return result.ok
      ? HttpResponse.json(result.order)
      : HttpResponse.json(
          { message: result.message },
          { status: result.status },
        );
  }),
];
