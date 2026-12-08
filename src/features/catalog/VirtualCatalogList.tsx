"use client";

/**
 * Day 2 – Performance Optimization
 * VirtualCatalogList renders a large (500+ item) flat list of product rows
 * using @tanstack/react-virtual so only DOM nodes in the viewport are mounted.
 *
 * Usage: drop it in any page that needs to display a huge collection.
 */
import { useRef, useCallback } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import Link from "next/link";
import Image from "next/image";
import { Star, ShoppingCart } from "lucide-react";
import { memo } from "react";
import type { Product } from "./schemas";
import { useCartStore } from "../cart/useCartStore";

// ─── Memoised Row ────────────────────────────────────────────────────────────
interface ProductRowProps {
  product: Product;
  onAddToCart: (product: Product) => void;
}

const ProductRow = memo(function ProductRow({
  product,
  onAddToCart,
}: ProductRowProps) {
  return (
    <div className="flex items-center gap-4 border-b border-slate-100 px-4 py-3 hover:bg-slate-50">
      <Image
        src={product.imageUrl}
        alt={product.title}
        width={56}
        height={56}
        className="h-14 w-14 flex-shrink-0 rounded-lg object-cover"
      />

      <Link
        href={`/products/${product.id}`}
        className="min-w-0 flex-1 font-medium text-slate-900 hover:text-indigo-600"
      >
        <span className="block truncate">{product.title}</span>
        <span className="flex items-center gap-1 text-xs text-amber-700">
          <Star
            className="h-3 w-3 fill-amber-400 text-amber-400"
            aria-hidden="true"
          />
          {product.rating.toFixed(1)}
          <span className="ml-2 text-slate-500 capitalize">
            {product.category}
          </span>
        </span>
      </Link>

      <span className="font-bold text-slate-900">${product.price}</span>

      <button
        type="button"
        aria-label={`Add ${product.title} to cart`}
        onClick={() => onAddToCart(product)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700"
      >
        <ShoppingCart className="h-4 w-4" aria-hidden="true" />
        Add
      </button>
    </div>
  );
});

// ─── Virtualised List ─────────────────────────────────────────────────────────
interface VirtualCatalogListProps {
  products: Product[];
  /** Height of the scrollable container in pixels (default: 600) */
  containerHeight?: number;
}

export function VirtualCatalogList({
  products,
  containerHeight = 600,
}: VirtualCatalogListProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const addItem = useCartStore((state) => state.addItem);

  // Stable callback so memoised rows don't re-render on parent re-renders
  const handleAddToCart = useCallback(
    (product: Product) => addItem(product),
    [addItem],
  );

  const rowVirtualizer = useVirtualizer({
    count: products.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 64, // px — approximate row height
    overscan: 5, // extra rows rendered above/below viewport
  });

  return (
    <div
      ref={parentRef}
      style={{ height: containerHeight, overflowY: "auto" }}
      className="rounded-xl border border-slate-200 bg-white shadow-xs"
      aria-label={`Product list (${products.length} items)`}
    >
      {/* Inner container sized to the total virtual height */}
      <div
        style={{ height: rowVirtualizer.getTotalSize(), position: "relative" }}
      >
        {rowVirtualizer.getVirtualItems().map((virtualRow) => {
          const product = products[virtualRow.index];
          if (!product) return null;
          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={rowVirtualizer.measureElement}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              <ProductRow product={product} onAddToCart={handleAddToCart} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
