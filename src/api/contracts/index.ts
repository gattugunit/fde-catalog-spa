import { z } from "zod";

export const CategorySchema = z.enum([
  "electronics",
  "workspace",
  "audio",
  "accessories",
]);
export type Category = z.infer<typeof CategorySchema>;

export const ProductSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string(),
  price: z.number().positive(),
  category: CategorySchema,
  rating: z.number().min(0).max(5),
  stock: z.number().int().nonnegative(),
  imageUrl: z.string().url(),
});

export type Product = z.infer<typeof ProductSchema>;
export const ProductListSchema = z.array(ProductSchema);

export const OrderSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  status: z.enum(["processing", "shipped", "delivered", "cancelled"]),
  total: z.number().positive(),
  items: z.array(
    z.object({
      productId: z.string(),
      title: z.string(),
      quantity: z.number().int().positive(),
      price: z.number().positive(),
    }),
  ),
});

export type Order = z.infer<typeof OrderSchema>;

// ---- Orders list: server-side pagination, sorting and filtering ----
// One schema shared by the Route Handler (validates the query string) and the
// client (builds it), so both sides agree on names, types and limits.
export const ORDER_SORT_FIELDS = [
  "createdAt",
  "id",
  "status",
  "total",
] as const;
export type OrderSortField = (typeof ORDER_SORT_FIELDS)[number];

export const OrderQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1), // 1-based, like most REST APIs
  pageSize: z.coerce.number().int().min(1).max(50).default(5),
  q: z.string().trim().max(100).default(""),
  sort: z.enum(ORDER_SORT_FIELDS).default("createdAt"),
  dir: z.enum(["asc", "desc"]).default("desc"),
});
export type OrderQuery = z.infer<typeof OrderQuerySchema>;

export const OrderPageSchema = z.object({
  items: z.array(OrderSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(), // matching orders across ALL pages
});
export type OrderPage = z.infer<typeof OrderPageSchema>;

// PATCH /api/orders/:id — the only change a customer may make is cancelling.
export const OrderPatchSchema = z.object({ status: z.literal("cancelled") });
