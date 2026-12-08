// Guards the shape of the mock catalog: the UI, E2E tests and demos rely on
// it being big enough to page through and covering every category.
import { describe, it, expect } from "vitest";
import { CategorySchema, ProductSchema } from "@/api/contracts";
import { useCartStore } from "@/features/cart/store/useCartStore";
import { PRODUCTS } from "../db";

describe("mock catalog data", () => {
  it("has at least 30 products, every one valid against the contract", () => {
    expect(PRODUCTS.length).toBeGreaterThanOrEqual(30);
    for (const product of PRODUCTS) {
      expect(() => ProductSchema.parse(product)).not.toThrow();
    }
  });

  it("has at least 6 products in every category", () => {
    for (const category of CategorySchema.options) {
      const count = PRODUCTS.filter((p) => p.category === category).length;
      expect(count, category).toBeGreaterThanOrEqual(6);
    }
  });

  it("uses unique ids, titles and images", () => {
    for (const key of ["id", "title", "imageUrl"] as const) {
      expect(new Set(PRODUCTS.map((p) => p[key])).size, key).toBe(
        PRODUCTS.length,
      );
    }
  });

  it("includes sold-out and low-stock products to exercise those states", () => {
    expect(PRODUCTS.some((p) => p.stock === 0)).toBe(true);
    expect(PRODUCTS.some((p) => p.stock > 0 && p.stock <= 5)).toBe(true);
  });
});

describe("cart store stock guard", () => {
  it("ignores a sold-out product", () => {
    const soldOut = PRODUCTS.find((p) => p.stock === 0)!;
    useCartStore.getState().addItem(soldOut);
    expect(useCartStore.getState().items).toEqual([]);
  });

  it("ignores a zero or negative quantity", () => {
    useCartStore.getState().addItem(PRODUCTS[1]!, 0);
    useCartStore.getState().addItem(PRODUCTS[1]!, -2);
    expect(useCartStore.getState().items).toEqual([]);
  });
});
