import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { ProductListSchema, type Product } from "@/api/contracts";

// Centralized query keys prevent typo bugs when invalidating cache later
export const catalogKeys = {
  all: ["products"] as const,
};

async function fetchProducts(): Promise<Product[]> {
  const { data } = await apiClient.get("/products");
  return ProductListSchema.parse(data);
}

const FIVE_MINUTES = 1000 * 60 * 5;

/**
 * @param initialProducts Products already rendered by the Server Component
 *   (src/app/(shop)/page.tsx). Seeding the cache with them means the first
 *   client render has data immediately: no spinner, no duplicate request.
 *   Without them (e.g. in tests) the hook fetches from /api/products.
 */
export function useProductsQuery(initialProducts?: Product[]) {
  return useQuery({
    queryKey: catalogKeys.all,
    queryFn: fetchProducts,
    initialData: initialProducts,
    staleTime: FIVE_MINUTES, // Data stays fresh for 5 minutes (no redundant refetches)
  });
}
