import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { AuthProvider } from "./features/auth/AuthContext";
import { RootLayout } from "./components/ui/RootLayout";
import { CatalogPage } from "./features/catalog/CatalogPage";
import { ProtectedRoute } from "./features/auth/ProtectedRoute";
import { LoginPage } from "./features/auth/LoginPage";

// Code splitting with React.lazy (Week 3 Routing requirement)
const ProductDetailPage = lazy(() =>
  import("./features/catalog/ProductDetailPage").then((m) => ({
    default: m.ProductDetailPage,
  })),
);

const CartPage = lazy(() =>
  import("./features/cart/pages/CartPage").then((m) => ({
    default: m.CartPage,
  })),
);

const PerfDemoPage = lazy(() =>
  import("./features/perf/PerfDemoPage").then((m) => ({
    default: m.PerfDemoPage,
  })),
);

const OrdersPage = lazy(() =>
  import("./features/orders/OrdersPage").then((m) => ({
    default: m.OrdersPage,
  })),
);

const CheckoutPage = lazy(() =>
  import("./features/checkout/CheckoutPage").then((m) => ({
    default: m.CheckoutPage,
  })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-4xl font-bold text-slate-900">404</h1>
      <p className="mt-2 text-slate-600">That page does not exist.</p>
      <Link
        to="/"
        className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:underline"
      >
        Return to Catalog
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense
            fallback={
              <div className="p-8 text-center text-sm text-slate-500">
                Loading view...
              </div>
            }
          >
            <Routes>
              <Route element={<RootLayout />}>
                <Route index element={<CatalogPage />} />
                <Route
                  path="products/:productId"
                  element={<ProductDetailPage />}
                />
                <Route path="cart" element={<CartPage />} />
                <Route path="perf-demo" element={<PerfDemoPage />} />
                {/* Placeholders we will replace in Phases 4 & 5 */}
                <Route path="checkout" element={<CheckoutPage />} />
                <Route
                  path="orders"
                  element={
                    <ProtectedRoute>
                      <OrdersPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
              <Route path="login" element={<LoginPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
