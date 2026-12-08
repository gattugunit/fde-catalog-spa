import { http, HttpResponse, delay } from "msw";
import type { Product, Order } from "../features/catalog/schemas";

const MOCK_PRODUCTS: Product[] = [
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
    title: "SONY WH-1000XM5 ANC Headphones",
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

const MOCK_ORDERS: Order[] = [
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

export const handlers = [
  http.get("/api/products", async () => {
    await delay(300); // Simulates network latency so we can test Skeleton loaders
    return HttpResponse.json(MOCK_PRODUCTS);
  }),

  http.get("/api/products/:id", async ({ params }) => {
    await delay(200);
    const product = MOCK_PRODUCTS.find((p) => p.id === params.id);
    if (!product) {
      return HttpResponse.json(
        { message: "Product not found" },
        { status: 404 },
      );
    }
    return HttpResponse.json(product);
  }),

  http.post("/api/auth/login", async () => {
    await delay(250);
    return HttpResponse.json({
      token: "mock-jwt-token-fde-2026",
      user: { id: "u-1", name: "Mohit", email: "mohit@fde.dev" },
    });
  }),

  http.get("/api/orders", async ({ request }) => {
    await delay(300);
    const authHeader = request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    return HttpResponse.json(MOCK_ORDERS);
  }),

  http.post("/api/orders", async ({ request }) => {
    await delay(400);
    const authHeader = request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const body = (await request.json()) as Omit<
      Order,
      "id" | "createdAt" | "status"
    >;
    const newOrder: Order = {
      ...body,
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      status: "processing",
    };
    MOCK_ORDERS.unshift(newOrder);
    return HttpResponse.json(newOrder, { status: 201 });
  }),
];
