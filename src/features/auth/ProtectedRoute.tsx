"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthContext";

/**
 * Client-side route guard. The session lives in localStorage, which the server
 * can't read, so the check runs in the browser after hydration.
 * (With an httpOnly cookie instead, this could move to Next's proxy/middleware
 * and redirect before any HTML is sent.)
 */
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isHydrated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.replace(`/login?from=${encodeURIComponent(pathname)}`);
    }
  }, [isHydrated, isAuthenticated, pathname, router]);

  if (!isHydrated || !isAuthenticated) {
    return (
      <p role="status" className="p-8 text-center text-sm text-slate-500">
        Checking your session...
      </p>
    );
  }

  return <>{children}</>;
}
