"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/ErrorState";

/**
 * Catches errors thrown while rendering any page in the (shop) group. The
 * header stays usable because this replaces only the page segment.
 * (Android analogy: a crash handler for one screen, not the whole app.)
 */
export default function ShopError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    // Hook for an error-reporting service (Sentry etc.) in production.
    console.error(error);
  }, [error]);

  // Server errors arrive with a generic message and a digest that matches
  // the server log entry; never show raw server details to users.
  const digest =
    error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <div className="mx-auto max-w-lg py-12">
      <ErrorState
        title="This page couldn't be loaded"
        message={
          digest
            ? `Please try again. If it keeps happening, quote reference ${digest}.`
            : "Please try again in a moment."
        }
        onRetry={retry}
      />
    </div>
  );
}
