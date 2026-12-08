"use client";

import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft } from "lucide-react";
import {
  useCartStore,
  selectTotalPrice,
} from "@/features/cart/store/useCartStore";

export function CartPage() {
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const totalPrice = useCartStore(selectTotalPrice);

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <ShoppingBag
          className="mx-auto h-10 w-10 text-slate-400"
          aria-hidden="true"
        />
        <h1 className="mt-3 text-xl font-bold text-slate-900">
          Your cart is empty
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Add hardware from the catalog before checking out.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Your Cart</h1>

      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-xs">
        {items.map(({ product, quantity }) => (
          <li key={product.id} className="flex items-center gap-4 p-4">
            <img
              src={product.imageUrl}
              alt={product.title}
              className="h-16 w-16 rounded-lg object-cover"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-900">
                {product.title}
              </p>
              <p className="mt-0.5 text-sm text-slate-500">
                ${product.price.toFixed(2)} each
              </p>
            </div>

            {/* Quantity controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Decrease quantity of ${product.title}`}
                onClick={() => updateQuantity(product.id, quantity - 1)}
                className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="w-6 text-center text-sm font-medium">
                {quantity}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${product.title}`}
                onClick={() => updateQuantity(product.id, quantity + 1)}
                className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Line total */}
            <p className="w-20 text-right font-semibold text-slate-900">
              ${(product.price * quantity).toFixed(2)}
            </p>

            {/* Remove */}
            <button
              type="button"
              aria-label={`Remove ${product.title} from cart`}
              onClick={() => removeItem(product.id)}
              className="rounded p-1 text-slate-400 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      {/* Summary + CTA */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-xs">
        <span className="text-lg font-bold text-slate-900">
          Total: ${totalPrice.toFixed(2)}
        </span>
        <Link
          href="/checkout"
          className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Proceed to Checkout
        </Link>
      </div>
    </div>
  );
}
