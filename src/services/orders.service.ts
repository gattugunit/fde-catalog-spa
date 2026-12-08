import { apiClient, parseResponse } from "@/api/client";
import {
  OrderPageSchema,
  OrderSchema,
  type CreateOrderRequest,
  type Order,
  type OrderPage,
  type OrderQuery,
} from "@/api/contracts";

export const ordersService = {
  async list(query: OrderQuery): Promise<OrderPage> {
    const { data } = await apiClient.get("/orders", { params: query });
    return parseResponse(OrderPageSchema, data);
  },

  /**
   * The Idempotency-Key lets the backend recognise a retried request (double
   * click, network retry) and return the first result instead of creating a
   * second order.
   */
  async create(
    body: CreateOrderRequest,
    idempotencyKey: string,
  ): Promise<Order> {
    const { data } = await apiClient.post("/orders", body, {
      headers: { "Idempotency-Key": idempotencyKey },
    });
    return parseResponse(OrderSchema, data);
  },

  async cancel(orderId: string): Promise<Order> {
    const { data } = await apiClient.patch(
      `/orders/${encodeURIComponent(orderId)}`,
      { status: "cancelled" },
    );
    return parseResponse(OrderSchema, data);
  },
};
