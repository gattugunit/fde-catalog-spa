"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, ShoppingBag, UserCheck, LogIn, LogOut } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import {
  useCartStore,
  selectTotalCount,
} from "@/features/cart/store/useCartStore";

const NAV = [
  { href: "/", label: "Catalog", exact: true },
  { href: "/orders", label: "My Orders", exact: false },
] as const;

/**
 * The only interactive part of the shell, so it is the only part shipped as a
 * Client Component. The surrounding layout stays a Server Component.
 */
export function SiteHeader() {
  const { user, isAuthenticated, logout } = useAuth();
  const cartCount = useCartStore(selectTotalCount);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      {/* Phones: logo + actions on the first row, navigation on a second
          full-width row. From sm (640px) up: everything on one row. */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:h-16 sm:flex-nowrap sm:px-6 sm:py-0">
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-slate-900"
        >
          <Package className="h-6 w-6 text-indigo-600" aria-hidden="true" />
          <span>FDE Store</span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="order-last -mx-3 flex w-full items-center gap-1 overflow-x-auto px-0 sm:order-none sm:mx-0 sm:w-auto sm:flex-1"
        >
          {NAV.map(({ href, label, exact }) => {
            const isActive = exact
              ? pathname === href
              : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/cart"
            aria-label="Shopping cart"
            className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Cart ({cartCount})</span>
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1 text-sm font-medium text-slate-700 sm:inline-flex">
                <UserCheck
                  className="h-4 w-4 text-emerald-600"
                  aria-hidden="true"
                />
                {user?.name}
              </span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </button>
            </div>
          ) : (
            <Link
              href={`/login?from=${encodeURIComponent(pathname)}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
