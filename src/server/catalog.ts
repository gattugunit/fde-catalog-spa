// Server-side data access for Server Components and static generation.
//
// Today: no API_BASE_URL → read the mock database directly (no HTTP hop,
// works at build time when no server is running yet).
// Next month: set API_BASE_URL to the real backend and these functions fetch
// from it instead. Pages don't change; only this file knows the difference.
import { getServerEnv } from "@/config/env";
import {
  ProductListSchema,
  ProductSchema,
  type Product,
} from "@/api/contracts";
import * as mockDb from "@/mocks/db";

/** Product data changes rarely: cache backend responses for an hour (ISR). */
const REVALIDATE_SECONDS = 3600;

async function fetchFromBackend(baseUrl: string, path: string) {
  return fetch(`${baseUrl}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: REVALIDATE_SECONDS, tags: ["products"] },
  });
}

export async function getProducts(): Promise<Product[]> {
  const { API_BASE_URL } = getServerEnv();
  if (!API_BASE_URL) return mockDb.getProducts();

  const res = await fetchFromBackend(API_BASE_URL, "/products");
  if (!res.ok) {
    throw new Error(`GET /products failed with ${res.status}`);
  }
  return ProductListSchema.parse(await res.json());
}

/** `undefined` when the product doesn't exist (the page then 404s). */
export async function getProductById(id: string): Promise<Product | undefined> {
  const { API_BASE_URL } = getServerEnv();
  if (!API_BASE_URL) return mockDb.getProductById(id);

  const res = await fetchFromBackend(
    API_BASE_URL,
    `/products/${encodeURIComponent(id)}`,
  );
  if (res.status === 404) return undefined;
  if (!res.ok) {
    throw new Error(`GET /products/${id} failed with ${res.status}`);
  }
  return ProductSchema.parse(await res.json());
}
