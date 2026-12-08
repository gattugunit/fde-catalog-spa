// src/mocks/db.ts
// The mock backend's "database". Delete it (with src/app/api and
// src/mocks/handlers.ts) once the real backend is connected. Used by:
//   - Next.js Route Handlers (src/app/api/**)  → the mock API in dev/prod
//   - src/server/catalog.ts                     → Server Components, when no
//                                                 API_BASE_URL is configured
//   - MSW handlers (src/mocks/handlers.ts)     → the API inside Vitest
import type { Order, OrderPage, OrderQuery, Product } from "@/api/contracts";

// 32 products, 8 per category. prod-1..prod-4 come first and are referenced
// by the seed order and the E2E tests; prod-10 and prod-17 are sold out.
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
  {
    id: "prod-5",
    title: "Studio Reference Headphones",
    description:
      "Closed-back monitoring headphones with a flat response for mixing, editing and long recording sessions.",
    price: 179,
    category: "audio",
    rating: 4.7,
    stock: 18,
    imageUrl:
      "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600&q=80",
  },
  {
    id: "prod-6",
    title: "AirTune True Wireless Earbuds",
    description:
      "Compact earbuds with adaptive noise cancellation, transparency mode and 30 hours of battery with the case.",
    price: 149,
    category: "audio",
    rating: 4.5,
    stock: 25,
    imageUrl:
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&q=80",
  },
  {
    id: "prod-7",
    title: "Boombox Portable Bluetooth Speaker",
    description:
      "Waterproof IP67 speaker with deep bass, 20-hour battery and a built-in power bank for your phone.",
    price: 129,
    category: "audio",
    rating: 4.6,
    stock: 30,
    imageUrl:
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&q=80",
  },
  {
    id: "prod-8",
    title: "Wooden Bookshelf Speakers (Pair)",
    description:
      "Powered two-way speakers with Bluetooth, optical input and warm, room-filling sound for a desk or shelf.",
    price: 249,
    category: "audio",
    rating: 4.4,
    stock: 9,
    imageUrl:
      "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=600&q=80",
  },
  {
    id: "prod-9",
    title: "Broadcast Dynamic Microphone",
    description:
      "Cardioid dynamic mic for podcasts and streaming; rejects room noise and works over USB-C or XLR.",
    price: 159,
    category: "audio",
    rating: 4.8,
    stock: 12,
    imageUrl:
      "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=600&q=80",
  },
  {
    id: "prod-10",
    title: "Sony WF-1000XM5 Earbuds",
    description:
      "Flagship noise-cancelling earbuds with LDAC hi-res audio, clear calls and wireless charging.",
    price: 299,
    category: "audio",
    rating: 4.7,
    stock: 0,
    imageUrl:
      "https://images.unsplash.com/photo-1631176093617-63490a3d785a?w=600&q=80",
  },
  {
    id: "prod-11",
    title: "Soundcore Space Wireless Headphones",
    description:
      "Over-ear ANC headphones with 40-hour battery, plush memory-foam cups and app-tunable EQ.",
    price: 99,
    category: "audio",
    rating: 4.3,
    stock: 40,
    imageUrl:
      "https://images.unsplash.com/photo-1612444530582-fc66183b16f7?w=600&q=80",
  },
  {
    id: "prod-12",
    title: "MacBook Air 13 M4 Laptop",
    description:
      "Fanless 13-inch laptop with an all-day battery, 16 GB unified memory and a bright Liquid Retina display.",
    price: 1099,
    category: "electronics",
    rating: 4.9,
    stock: 7,
    imageUrl:
      "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=600&q=80",
  },
  {
    id: "prod-13",
    title: "Dell XPS 14 Ultrabook",
    description:
      "Thin and light 14-inch laptop with a 3K OLED screen, Intel Core Ultra processor and 1 TB SSD.",
    price: 1399,
    category: "electronics",
    rating: 4.6,
    stock: 4,
    imageUrl:
      "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=600&q=80",
  },
  {
    id: "prod-14",
    title: "iPad Air 11 with Pencil",
    description:
      "11-inch tablet with M-series chip, Apple Pencil support and a laminated display for notes and sketching.",
    price: 649,
    category: "electronics",
    rating: 4.8,
    stock: 15,
    imageUrl:
      "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&q=80",
  },
  {
    id: "prod-15",
    title: "Apple Watch Series 10",
    description:
      "Smartwatch with an always-on display, ECG and sleep tracking, and up to 18 hours of battery.",
    price: 399,
    category: "electronics",
    rating: 4.7,
    stock: 20,
    imageUrl:
      "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=600&q=80",
  },
  {
    id: "prod-16",
    title: "Canon EOS Rebel DSLR Kit",
    description:
      "24 MP DSLR with an 18-55 mm lens, fast autofocus and Wi-Fi transfer: ideal for product shots and events.",
    price: 749,
    category: "electronics",
    rating: 4.5,
    stock: 6,
    imageUrl:
      "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=600&q=80",
  },
  {
    id: "prod-17",
    title: "iPhone 16 Smartphone",
    description:
      "6.1-inch smartphone with a 48 MP camera, USB-C and a full day of battery life.",
    price: 799,
    category: "electronics",
    rating: 4.6,
    stock: 0,
    imageUrl:
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&q=80",
  },
  {
    id: "prod-18",
    title: "Smart Home Hub Speaker",
    description:
      "Voice assistant hub that controls lights, plugs and thermostats over Wi-Fi, Thread and Zigbee.",
    price: 129,
    category: "electronics",
    rating: 4.2,
    stock: 35,
    imageUrl:
      "https://images.unsplash.com/photo-1558089687-f282ffcbc126?w=600&q=80",
  },
  {
    id: "prod-19",
    title: "Slim Wireless Keyboard",
    description:
      "Low-profile scissor-switch keyboard with quiet keys, multi-device Bluetooth and a rechargeable battery.",
    price: 99,
    category: "workspace",
    rating: 4.5,
    stock: 28,
    imageUrl:
      "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=600&q=80",
  },
  {
    id: "prod-20",
    title: "UltraSharp 27 4K Monitor",
    description:
      "27-inch IPS monitor with 4K resolution, 98% DCI-P3 colour and a single USB-C cable for video and charging.",
    price: 549,
    category: "workspace",
    rating: 4.8,
    stock: 10,
    imageUrl:
      "https://images.unsplash.com/photo-1585792180666-f7347c490ee2?w=600&q=80",
  },
  {
    id: "prod-21",
    title: "Ergonomic Mesh Office Chair",
    description:
      "Breathable task chair with adjustable lumbar support, 4D armrests and a synchronised tilt.",
    price: 329,
    category: "workspace",
    rating: 4.4,
    stock: 8,
    imageUrl:
      "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=600&q=80",
  },
  {
    id: "prod-22",
    title: "Architect LED Desk Lamp",
    description:
      "Adjustable steel desk lamp with a warm, flicker-free LED and a weighted base.",
    price: 69,
    category: "workspace",
    rating: 4.3,
    stock: 45,
    imageUrl:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&q=80",
  },
  {
    id: "prod-23",
    title: "Retro 65% Mechanical Keyboard",
    description:
      "Compact hot-swappable keyboard with PBT keycaps, gasket mount and linear switches.",
    price: 139,
    category: "workspace",
    rating: 4.7,
    stock: 16,
    imageUrl:
      "https://images.unsplash.com/photo-1625948515291-69613efd103f?w=600&q=80",
  },
  {
    id: "prod-24",
    title: "iMac 24 All-in-One Desktop",
    description:
      "24-inch 4.5K all-in-one with an M-series chip, studio-quality mics and a 1080p camera.",
    price: 1299,
    category: "workspace",
    rating: 4.8,
    stock: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&q=80",
  },
  {
    id: "prod-25",
    title: "Aluminium Laptop Stand",
    description:
      "Raises your laptop to eye level for better posture; folds flat and fits laptops from 10 to 16 inches.",
    price: 49,
    category: "workspace",
    rating: 4.6,
    stock: 60,
    imageUrl:
      "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&q=80",
  },
  {
    id: "prod-26",
    title: "Honeycomb Ultralight Gaming Mouse",
    description:
      "58 g wired gaming mouse with a 26K DPI optical sensor and ultra-flexible paracord cable.",
    price: 59,
    category: "accessories",
    rating: 4.5,
    stock: 33,
    imageUrl:
      "https://images.unsplash.com/photo-1613141411244-0e4ac259d217?w=600&q=80",
  },
  {
    id: "prod-27",
    title: "Pro Wireless Gaming Mouse",
    description:
      "Lightweight wireless esports mouse with a 1 ms connection and 70-hour battery.",
    price: 129,
    category: "accessories",
    rating: 4.7,
    stock: 14,
    imageUrl:
      "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=600&q=80",
  },
  {
    id: "prod-28",
    title: "Xbox Wireless Controller",
    description:
      "Textured-grip controller with a hybrid D-pad that works with Xbox, PC and phones over Bluetooth.",
    price: 59,
    category: "accessories",
    rating: 4.7,
    stock: 26,
    imageUrl:
      "https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?w=600&q=80",
  },
  {
    id: "prod-29",
    title: "DualSense Wireless Controller",
    description:
      "Controller with haptic feedback, adaptive triggers and a built-in microphone.",
    price: 69,
    category: "accessories",
    rating: 4.8,
    stock: 19,
    imageUrl:
      "https://images.unsplash.com/photo-1606318801954-d46d46d3360a?w=600&q=80",
  },
  {
    id: "prod-30",
    title: "65W USB-C GaN Charger",
    description:
      "Compact charger that powers a laptop, tablet and phone; comes with a 2 m USB-C cable.",
    price: 45,
    category: "accessories",
    rating: 4.6,
    stock: 50,
    imageUrl:
      "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600&q=80",
  },
  {
    id: "prod-31",
    title: "20W Fast Charging Power Adapter",
    description:
      "Pocket-sized USB-C adapter that charges a phone to 50% in about 30 minutes.",
    price: 19,
    category: "accessories",
    rating: 4.4,
    stock: 80,
    imageUrl:
      "https://images.unsplash.com/photo-1600490722773-35753aea6332?w=600&q=80",
  },
  {
    id: "prod-32",
    title: "Magnetic Sport Watch Band",
    description:
      "Soft silicone band with a magnetic clasp; sweat-resistant and fits 41-45 mm watches.",
    price: 29,
    category: "accessories",
    rating: 4.2,
    stock: 70,
    imageUrl:
      "https://images.unsplash.com/photo-1631281956016-3cdc1b2fe5fb?w=600&q=80",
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
