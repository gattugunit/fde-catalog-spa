"use client";

import { ShoppingCart } from "lucide-react";
import type { Product } from "@/api/contracts";
import { useCartStore } from "@/features/cart/store/useCartStore";

/**
 * A "client island": the product page is a Server Component (zero JS for the
 * text and image), and only this button hydrates because it needs onClick and
 * the Zustand store. Props crossing the server→client boundary must be
 * serialisable — a plain Product object is fine, a function would not be.
 */
export function AddToCartButton({ product }: { product: Product }) {
  const addItem = useCartStore((state) => state.addItem);
  const quantity = useCartStore(
    (state) =>
      state.items.find((i) => i.product.id === product.id)?.quantity ?? 0,
  );

  const isSoldOut = product.stock === 0;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => addItem(product)}
        disabled={isSoldOut || quantity >= product.stock}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50"
      >
        <ShoppingCart className="h-5 w-5" aria-hidden="true" />
        {isSoldOut ? "Sold out" : "Add to Cart"}
      </button>
      <p role="status" className="min-h-5 text-center text-sm text-slate-600">
        {quantity > 0
          ? `${quantity} in your cart${quantity >= product.stock ? " (all available stock)" : ""}`
          : ""}
      </p>
    </div>
  );
}
