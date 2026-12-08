import { Link, NavLink, Outlet } from "react-router";
import { Package, ShoppingBag, UserCheck, LogIn, LogOut } from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext";
import {
  useCartStore,
  selectTotalCount,
} from "../../features/cart/useCartStore";
export function RootLayout() {
  const { user, isAuthenticated, login, logout } = useAuth();

  const cartCount = useCartStore(selectTotalCount);
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-indigo-50 text-indigo-700"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2 font-bold text-slate-900"
            >
              <Package className="h-6 w-6 text-indigo-600" aria-hidden="true" />
              <span>FDE Store</span>
            </Link>

            <nav
              aria-label="Main navigation"
              className="flex items-center gap-1"
            >
              <NavLink to="/" end className={navLinkClass}>
                Catalog
              </NavLink>
              <NavLink to="/orders" className={navLinkClass}>
                My Orders
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/cart"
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
              <button
                type="button"
                onClick={() => login("mohit@fde.dev")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
