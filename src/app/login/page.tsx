import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginPage } from "@/features/auth/LoginPage";

export const metadata: Metadata = { title: "Sign In" };

// LoginPage reads ?from= with useSearchParams. In a statically rendered route
// that must sit inside <Suspense>, so the static shell can build without it.
export default function Page() {
  return (
    <Suspense>
      <LoginPage />
    </Suspense>
  );
}
