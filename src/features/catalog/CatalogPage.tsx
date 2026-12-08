"use client";

import { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { useProductsQuery } from "@/features/catalog/hooks/useProductsQuery";
import type { Product } from "@/api/contracts";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/features/catalog/components/ProductCard";
import { CategorySchema, type Category } from "@/api/contracts";
import { useDebounce } from "@/hooks/useDebounce";
import { useCartStore } from "@/features/cart/store/useCartStore";

const CATEGORIES: Array<"all" | Category> = ["all", ...CategorySchema.options];

interface CatalogPageProps {
  /** Server-rendered products; see useProductsQuery */
  initialProducts?: Product[];
}

export function CatalogPage({ initialProducts }: CatalogPageProps = {}) {
  const {
    data: products,
    isLoading,
    isError,
    error,
    refetch,
  } = useProductsQuery(initialProducts);

  const addItem = useCartStore((state) => state.addItem);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"all" | Category>(
    "all",
  );
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">(
    "featured",
  );

  const debouncedSearch = useDebounce(search, 250);

  // Derived state: computed cleanly from server data + UI filter state (no useEffect needed!)
  const filteredProducts = useMemo(() => {
    if (!products) return [];

    const query = debouncedSearch.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" || product.category === selectedCategory;
      const matchesQuery =
        !query ||
        product.title.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });

    if (sortBy === "price-asc") {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    return filtered;
  }, [products, debouncedSearch, selectedCategory, sortBy]);

  return (
    <section aria-labelledby="catalog-heading" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1
            id="catalog-heading"
            className="text-2xl font-bold tracking-tight text-slate-900"
          >
            FDE Gear &amp; Hardware Catalog
          </h1>
          <p className="text-sm text-slate-600">
            Curated workstation essentials for engineers.
          </p>
        </div>

        {/* Accessible Search Input with explicit label */}
        <div className="relative w-full sm:w-72">
          <label htmlFor="product-search" className="sr-only">
            Search products
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="product-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search keyboards, audio, docks..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>
      </div>

      {/* Category Pills & Sort Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div
          role="group"
          aria-label="Filter by category"
          className="flex flex-wrap gap-2"
        >
          {CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium capitalize transition ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-sm text-slate-600">
            Sort:
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* State 1: Loading Skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      )}

      {/* State 2: Error State with Retry */}
      {isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-center"
        >
          <p className="font-medium text-red-800">
            Failed to load products: {error.message}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* State 3: Empty Filter Result */}
      {!isLoading && !isError && filteredProducts.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center">
          <p className="text-base font-medium text-slate-900">
            No products match your filters
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search or switching categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSelectedCategory("all");
            }}
            className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* State 4: Responsive CSS Grid */}
      {!isLoading && !isError && filteredProducts.length > 0 && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              imagePreload={index < 3}
              onAddToCart={addItem}
            />
          ))}
        </div>
      )}
    </section>
  );
}
