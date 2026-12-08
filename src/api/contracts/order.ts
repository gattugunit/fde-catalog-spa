// Order contracts: GET/POST /orders, PATCH /orders/:id
import { z } from "zod";

export const OrderStatusSchema = z.enum([
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const OrderItemSchema = z.object({
  productId: z.string(),
  title: z.string(),
  quantity: z.number().int().positive(),
  price: z.number().positive(),
});
export type OrderItem = z.infer<typeof OrderItemSchema>;

export const OrderSchema = z.object({
  id: z.string(),
  createdAt: z.string(), // ISO 8601
  status: OrderStatusSchema,
  total: z.number().positive(),
  items: z.array(OrderItemSchema),
});
export type Order = z.infer<typeof OrderSchema>;

/** POST /orders body. Send an `Idempotency-Key` header with it. */
export const CreateOrderRequestSchema = OrderSchema.pick({
  items: true,
  total: true,
});
export type CreateOrderRequest = z.infer<typeof CreateOrderRequestSchema>;

// ---- GET /orders: server-side pagination, sorting and filtering ----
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

/** PATCH /orders/:id body: the only change a customer may make is cancelling. */
export const OrderPatchSchema = z.object({ status: z.literal("cancelled") });
export type OrderPatch = z.infer<typeof OrderPatchSchema>;
