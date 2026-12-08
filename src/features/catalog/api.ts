import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../../api/client";
import { ProductListSchema, ProductSchema, type Product } from "./schemas";

// Centralized query keys prevent typo bugs when invalidating cache later
export const catalogKeys = {
  all: ["products"] as const,
  detail: (id: string) => ["products", id] as const,
};

async function fetchProducts(): Promise<Product[]> {
  const { data } = await apiClient.get("/products");
  return ProductListSchema.parse(data);
}

async function fetchProductById(id: string): Promise<Product> {
  const { data } = await apiClient.get(`/products/${id}`);
  return ProductSchema.parse(data);
}

export function useProductsQuery() {
  return useQuery({
    queryKey: catalogKeys.all,
    queryFn: fetchProducts,
    staleTime: 1000 * 60 * 5, // Data stays fresh for 5 minutes (no redundant refetches)
  });
}

export function useProductDetailQuery(id: string) {
  return useQuery({
    queryKey: catalogKeys.detail(id),
    queryFn: () => fetchProductById(id),
    enabled: Boolean(id), // Only run query when `id` is defined
  });
}
