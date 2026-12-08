import { Link, useParams } from "react-router";
import { ArrowLeft, Star, CheckCircle2, ShoppingCart } from "lucide-react";
import { useProductDetailQuery } from "./api";
import { useCartStore } from "../cart/useCartStore";

export function ProductDetailPage() {
  const { productId = "" } = useParams();
  const addItem = useCartStore((state) => state.addItem);
  const {
    data: product,
    isLoading,
    isError,
  } = useProductDetailQuery(productId);

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-5 w-32 rounded bg-slate-200" />
        <div className="grid gap-8 md:grid-cols-2">
          <div className="aspect-4/3 rounded-2xl bg-slate-200" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 rounded bg-slate-200" />
            <div className="h-6 w-24 rounded bg-slate-200" />
            <div className="h-24 w-full rounded bg-slate-100" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-slate-200 bg-white p-8 text-center"
      >
        <h1 className="text-xl font-bold text-slate-900">Product Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The item you are looking for does not exist or has been removed.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Catalog
      </Link>

      <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:grid-cols-2 md:p-8">
        <div className="overflow-hidden rounded-xl bg-slate-100">
          <img
            src={product.imageUrl}
            alt={product.title}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 capitalize">
                {product.category}
              </span>
              <span className="flex items-center gap-1 text-sm font-medium text-amber-600">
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

            <div className="flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>In stock ({product.stock} units ready to ship)</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => addItem(product)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}
