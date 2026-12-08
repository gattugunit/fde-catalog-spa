"use client";

import { memo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star, ShoppingCart, Plus, Minus } from "lucide-react";
import type { Product } from "@/api/contracts";
import { useCartStore } from "@/features/cart/store/useCartStore";

interface ProductCardProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
  /** Preload above-the-fold images: they are the catalog's LCP candidates */
  imagePreload?: boolean;
}

export const ProductCard = memo(function ProductCard({
  product,
  onAddToCart,
  imagePreload = false,
}: ProductCardProps) {
  // Fine-grained selector: this card only re-renders when its own quantity changes
  const quantity = useCartStore(
    (state) =>
      state.items.find((item) => item.product.id === product.id)?.quantity ?? 0,
  );
  const addItem = useCartStore((state) => state.addItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);

  const handleAdd = () => {
    if (onAddToCart) {
      onAddToCart(product);
    } else {
      addItem(product);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <Link
        href={`/products/${product.id}`}
        className="relative aspect-4/3 overflow-hidden bg-slate-100"
      >
        <Image
          src={product.imageUrl}
          alt={product.title}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          preload={imagePreload}
          className="object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute top-3 left-3 rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 capitalize">
          {product.category}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2">
          <Link
            href={`/products/${product.id}`}
            className="line-clamp-1 font-semibold text-slate-900 hover:text-indigo-600"
          >
            {product.title}
          </Link>
          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-amber-700">
            <Star
              className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
              aria-hidden="true"
            />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <p className="mb-4 line-clamp-2 text-sm text-slate-600">
          {product.description}
        </p>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-lg font-bold text-slate-900">
            ${product.price}
          </span>

          {quantity === 0 ? (
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              Add
            </button>
          ) : (
            <div
              role="group"
              aria-label={`Quantity controls for ${product.title}`}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 p-1"
            >
              <button
                type="button"
                aria-label={`Decrease quantity of ${product.title}`}
                onClick={() => updateQuantity(product.id, quantity - 1)}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-indigo-700 shadow-2xs transition hover:bg-indigo-100"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <span className="min-w-7 text-center text-sm font-semibold text-indigo-900">
                {quantity}
              </span>

              <button
                type="button"
                aria-label={`Increase quantity of ${product.title}`}
                disabled={quantity >= product.stock}
                onClick={() => updateQuantity(product.id, quantity + 1)}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
});

export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      <div className="aspect-4/3 animate-pulse bg-slate-200" />
      <div className="space-y-3 p-4">
        <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
        <div className="flex items-center justify-between pt-3">
          <div className="h-6 w-16 animate-pulse rounded bg-slate-200" />
          <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
