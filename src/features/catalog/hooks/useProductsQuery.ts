import { useQuery } from "@tanstack/react-query";
import type { Product } from "@/api/contracts";
import { productsService } from "@/services/products.service";

// Centralized query keys prevent typo bugs when invalidating cache later
export const catalogKeys = {
  all: ["products"] as const,
};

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
    queryFn: productsService.list,
    initialData: initialProducts,
    staleTime: FIVE_MINUTES, // Data stays fresh for 5 minutes (no redundant refetches)
  });
}
