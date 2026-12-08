// Data access for products: plain async functions, no React. Hooks (and
// anything else) call these; components never call apiClient directly.
import { apiClient, parseResponse } from "@/api/client";
import {
  ProductListSchema,
  ProductSchema,
  type Product,
} from "@/api/contracts";

export const productsService = {
  async list(): Promise<Product[]> {
    const { data } = await apiClient.get("/products");
    return parseResponse(ProductListSchema, data);
  },

  async getById(id: string): Promise<Product> {
    const { data } = await apiClient.get(`/products/${encodeURIComponent(id)}`);
    return parseResponse(ProductSchema, data);
  },
};
