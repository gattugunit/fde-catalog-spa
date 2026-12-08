"use client";

/**
 * Day 2 – Large-List Performance Demo
 * Generates 500 synthetic products and renders them through VirtualCatalogList.
 * Navigate to /perf-demo in dev to verify virtualisation is working.
 */
import { useMemo } from "react";
import { VirtualCatalogList } from "@/features/catalog/components/VirtualCatalogList";
import type { Product } from "@/api/contracts";

const CATEGORIES = [
  "electronics",
  "workspace",
  "audio",
  "accessories",
] as const;

function generateProducts(count: number): Product[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `perf-${i}`,
    title: `Performance Product ${i + 1}`,
    description: `Auto-generated demo item #${i + 1} for virtualisation testing.`,
    price: Number(((i % 50) * 9.99 + 9.99).toFixed(2)),
    category: CATEGORIES[i % CATEGORIES.length]!,
    rating: Number((3 + (i % 20) / 10).toFixed(1)),
    stock: (i % 10) + 1,
    imageUrl: `https://picsum.photos/seed/${i}/200/200`,
  }));
}

export function PerfDemoPage() {
  // useMemo so the list isn't regenerated on every render
  const products = useMemo(() => generateProducts(500), []);

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Virtualisation Demo — 500 Items
        </h1>
        <p className="text-sm text-slate-600">
          Only ~10 DOM nodes are mounted at a time regardless of list size. Open
          DevTools → Elements to verify.
        </p>
      </div>

      {/* Synthetic products have no detail pages, so rows don't link anywhere */}
      <VirtualCatalogList
        products={products}
        containerHeight={640}
        linkToDetail={false}
      />
    </section>
  );
}
