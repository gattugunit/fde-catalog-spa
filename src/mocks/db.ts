// src/mocks/db.ts
// The mock backend's "database". Delete it (with src/app/api and
// src/mocks/handlers.ts) once the real backend is connected. Used by:
//   - Next.js Route Handlers (src/app/api/**)  → the mock API in dev/prod
//   - src/server/catalog.ts                     → Server Components, when no
//                                                 API_BASE_URL is configured
//   - MSW handlers (src/mocks/handlers.ts)     → the API inside Vitest
import type { Order, OrderPage, OrderQuery, Product } from "@/api/contracts";

export const PRODUCTS: Product[] = [
  {
    id: "prod-1",
    title: "Keychron Q1 Pro Mechanical Keyboard",
    description:
      "Wireless QMK/VIA custom mechanical keyboard with tactile banana switches.",
    price: 199,
    category: "workspace",
    rating: 4.9,
    stock: 14,
    imageUrl:
      "https://images.unsplash.com/photo-1595225476474-87563907a212?w=600&q=80",
  },
  {
    id: "prod-2",
    title: "Sony WH-1000XM5 ANC Headphones",
    description:
      "Industry-leading noise cancellation with 30-hour battery and multipoint Bluetooth.",
    price: 349,
    category: "audio",
    rating: 4.8,
    stock: 8,
    imageUrl:
      "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=600&q=80",
  },
  {
    id: "prod-3",
    title: "CalDigit TS4 Thunderbolt 4 Dock",
    description:
      "18-port connectivity powerhouse with 98W charging for MacBook Pro setups.",
    price: 399,
    category: "electronics",
    rating: 4.7,
    stock: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=600&q=80",
  },
  {
    id: "prod-4",
    title: "Logitech MX Master 3S",
    description:
      "Ergonomic wireless mouse with 8K DPI tracking and quiet MagSpeed scrolling.",
    price: 99,
    category: "accessories",
    rating: 4.9,
    stock: 22,
    imageUrl:
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&q=80",
  },
];

export async function getProducts(): Promise<Product[]> {
  return PRODUCTS;
}

export async function getProductById(id: string): Promise<Product | undefined> {
  return PRODUCTS.find((p) => p.id === id);
}

const SEED_ORDERS: Order[] = [
  {
    id: "ORD-9041",
    createdAt: "2026-11-12T10:30:00Z",
    status: "delivered",
    total: 298,
    items: [
      {
        productId: "prod-1",
        title: "Keychron Q1 Pro Mechanical Keyboard",
        quantity: 1,
        price: 199,
      },
      {
        productId: "prod-4",
        title: "Logitech MX Master 3S",
        quantity: 1,
        price: 99,
      },
    ],
  },
];

// In-memory order store. Fine for a demo: on Vercel each serverless instance
// keeps its own copy, so a new order may not appear if a different instance
// answers the next GET. A real app would use a database here.
let orders: Order[] = structuredClone(SEED_ORDERS);

/**
 * Filter, sort and slice on the "server" so the browser only ever downloads
 * one page. A real backend would do this in SQL (WHERE / ORDER BY / LIMIT
 * OFFSET); the shape of the response is what matters to the client.
 */
export function queryOrders({
  page,
  pageSize,
  q,
  sort,
  dir,
}: OrderQuery): OrderPage {
  const needle = q.toLowerCase();
  const matches = needle
    ? orders.filter(
        (o) =>
          o.id.toLowerCase().includes(needle) ||
          o.items.some((i) => i.title.toLowerCase().includes(needle)),
      )
    : orders;

  const sign = dir === "asc" ? 1 : -1;
  // Array.prototype.sort is stable, so equal keys keep newest-first order.
  const sorted = [...matches].sort((a, b) => {
    const x = a[sort];
    const y = b[sort];
    return (x < y ? -1 : x > y ? 1 : 0) * sign;
  });

  const start = (page - 1) * pageSize;
  return {
    items: sorted.slice(start, start + pageSize),
    page,
    pageSize,
    total: matches.length,
  };
}

export function createOrder(input: Pick<Order, "items" | "total">): Order {
  const order: Order = {
    ...input,
    id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
    createdAt: new Date().toISOString(),
    status: "processing",
  };
  orders = [order, ...orders];
  return order;
}

export type CancelResult =
  | { ok: true; order: Order }
  | { ok: false; status: 404 | 409; message: string };

/** Only orders that haven't shipped yet can be cancelled. */
export function cancelOrder(id: string): CancelResult {
  const existing = orders.find((o) => o.id === id);
  if (!existing) return { ok: false, status: 404, message: "Order not found" };
  if (existing.status !== "processing") {
    return {
      ok: false,
      status: 409,
      message: `Order is already ${existing.status}`,
    };
  }
  const order: Order = { ...existing, status: "cancelled" };
  orders = orders.map((o) => (o.id === id ? order : o));
  return { ok: true, order };
}

/** Test helper: restore the seed data between tests. */
export function resetOrders() {
  orders = structuredClone(SEED_ORDERS);
}

export const MOCK_USER = { id: "u-1", name: "Mohit", email: "mohit@fde.dev" };

/** The mock API's one account. Documented in the README and on /login. */
export const DEMO_CREDENTIALS = {
  email: MOCK_USER.email,
  password: "fde-demo-2026",
};

export function checkCredentials(email: string, password: string) {
  return (
    email.toLowerCase() === DEMO_CREDENTIALS.email &&
    password === DEMO_CREDENTIALS.password
  );
}
