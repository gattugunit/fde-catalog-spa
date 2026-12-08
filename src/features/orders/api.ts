import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiClient } from "../../api/client";
import {
  OrderPageSchema,
  OrderSchema,
  type Order,
  type OrderPage,
  type OrderQuery,
} from "../catalog/schemas";

// Hierarchical keys: invalidating `all` refreshes every cached page at once.
export const orderKeys = {
  all: ["orders"] as const,
  lists: () => [...orderKeys.all, "list"] as const,
  list: (query: OrderQuery) => [...orderKeys.lists(), query] as const,
};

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

async function fetchOrders(query: OrderQuery): Promise<OrderPage> {
  const { data } = await apiClient.get("/orders", { params: query });
  return OrderPageSchema.parse(data);
}

export function useOrdersQuery(query: OrderQuery) {
  return useQuery({
    queryKey: orderKeys.list(query),
    queryFn: () => fetchOrders(query),
    // Keep showing the current page while the next one loads, instead of
    // flashing the loading state on every page/sort/filter change.
    placeholderData: keepPreviousData,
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
