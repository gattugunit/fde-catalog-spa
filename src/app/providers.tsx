"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/Toaster";
import { AuthProvider } from "@/features/auth/AuthContext";
import { useCartStore } from "@/features/cart/store/useCartStore";

// Developer tool: only in `next dev`, and loaded as its own chunk so it never
// weighs down the app code. In production builds this is a no-op component.
const ReactQueryDevtools =
  process.env.NODE_ENV === "development"
    ? dynamic(() =>
        import("@tanstack/react-query-devtools").then(
          (m) => m.ReactQueryDevtools,
        ),
      )
    : () => null;

/**
 * Everything that needs React context or browser APIs, gathered in one
 * Client Component so the root layout itself can stay a Server Component.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  // One QueryClient per browser tab. Created in state (not module scope) so
  // the server never shares a cache between different users' requests.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );

  // The cart store skips auto-hydration (see useCartStore); load it now that
  // we're in the browser and the server HTML has been hydrated.
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
      <Toaster />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
