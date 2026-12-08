import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiClient } from "../../api/client";
import { toast } from "@/components/ui/toast";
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

/**
 * Optimistic update: the row flips to "cancelled" the instant the user
 * confirms, before the server answers. The lifecycle:
 *   onMutate  → pause in-flight fetches, snapshot the cache, write the guess
 *   onError   → put the snapshot back (rollback) and tell the user
 *   onSuccess → confirm to the user
 *   onSettled → refetch either way, so the cache ends up matching the server
 *
 * Toasts live here (in the hook's own options), not in mutate() callbacks,
 * because these keep running even if the user navigates away mid-request.
 */
export function useCancelOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string): Promise<Order> => {
      const { data } = await apiClient.patch(
        `/orders/${encodeURIComponent(orderId)}`,
        { status: "cancelled" },
      );
      return OrderSchema.parse(data);
    },

    onMutate: async (orderId) => {
      // A refetch landing now would overwrite our optimistic write.
      await queryClient.cancelQueries({ queryKey: orderKeys.lists() });

      // Every cached page/sort/filter combination that might show this order.
      const snapshots = queryClient.getQueriesData<OrderPage>({
        queryKey: orderKeys.lists(),
      });

      queryClient.setQueriesData<OrderPage>(
        { queryKey: orderKeys.lists() },
        (page) =>
          page && {
            ...page,
            items: page.items.map((o) =>
              o.id === orderId ? { ...o, status: "cancelled" as const } : o,
            ),
          },
      );

      return { snapshots }; // becomes `context` in onError
    },

    onError: (error, orderId, context) => {
      context?.snapshots.forEach(([key, data]) =>
        queryClient.setQueryData(key, data),
      );
      toast.error(`Couldn't cancel ${orderId}: ${error.message}`);
    },

    onSuccess: (order) => {
      toast.success(`Order ${order.id} cancelled`);
    },

    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() }),
  });
}
