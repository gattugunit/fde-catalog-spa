// Server Component (no "use client"): rendered to HTML at build time by
// src/app/(shop)/products/[id]/page.tsx. No hooks, no event handlers here.
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Star,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import type { Product } from "@/api/contracts";
import { AddToCartButton } from "./AddToCartButton";

export function ProductDetail({ product }: { product: Product }) {
  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Catalog
      </Link>

      <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:grid-cols-2 md:p-8">
        {/* Fixed aspect box + `fill` reserves space before the image loads (no CLS) */}
        <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-slate-100">
          <Image
            src={product.imageUrl}
            alt={product.title}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            preload // The hero image is this page's LCP element
            className="object-cover"
          />
        </div>

        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 capitalize">
                {product.category}
              </span>
              <span className="flex items-center gap-1 text-sm font-medium text-amber-700">
                <Star
                  className="h-4 w-4 fill-amber-400 text-amber-400"
                  aria-hidden="true"
                />
                {product.rating.toFixed(1)} rating
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              {product.title}
            </h1>
            <p className="text-3xl font-extrabold text-slate-900">
              ${product.price}
            </p>
            <p className="leading-relaxed text-slate-600">
              {product.description}
            </p>

            <StockStatus stock={product.stock} />
          </div>

          <AddToCartButton product={product} />
        </div>
      </div>
    </div>
  );
}

/** At or below this many units, show "Only N left". */
const LOW_STOCK = 5;

/** Stock line: sold out, low stock (creates urgency honestly), or in stock. */
function StockStatus({ stock }: { stock: number }) {
  if (stock === 0) {
    return (
      <div className="flex items-center gap-2 text-sm font-medium text-red-700">
        <XCircle className="h-4 w-4" aria-hidden="true" />
        <span>Out of stock</span>
      </div>
    );
  }
  if (stock <= LOW_STOCK) {
    return (
      <div className="flex items-center gap-2 text-sm font-medium text-amber-800">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        <span>Only {stock} left in stock</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 text-sm text-emerald-700">
      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
      <span>In stock ({stock} units ready to ship)</span>
    </div>
  );
}
