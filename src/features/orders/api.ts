import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../api/client";
import { OrderSchema, type Order } from "../catalog/schemas";

export const orderKeys = {
  all: ["orders"] as const,
};

const OrderListSchema = z.array(OrderSchema);

export interface CreateOrderPayload {
  total: number;
  idempotencyKey: string;
  items: Array<{
    productId: string;
    title: string;
    quantity: number;
    price: number;
  }>;
}

export function useOrdersQuery() {
  return useQuery({
    queryKey: orderKeys.all,
    queryFn: async (): Promise<Order[]> => {
      const { data } = await apiClient.get("/orders");
      return OrderListSchema.parse(data);
    },
  });
}

export function useCreateOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateOrderPayload): Promise<Order> => {
      const { idempotencyKey, ...body } = payload;
      const { data } = await apiClient.post("/orders", body, {
        headers: { "Idempotency-Key": idempotencyKey },
      });
      return OrderSchema.parse(data);
    },
    onSuccess: () => {
      // Invalidate cached orders so "My Orders" refetches fresh data automatically
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}
