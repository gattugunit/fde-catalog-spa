"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { useAuth } from "./AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("mohit@fde.dev");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTo = safeRedirect(searchParams.get("from"));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await login(email);
      router.replace(redirectTo);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-8 shadow-xs"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Sign In Required
            </h1>
            <p className="text-xs text-slate-500">
              Sign in to view your protected order history.
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-slate-700"
          >
            Work Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSubmitting ? "Signing in..." : "Sign In & Continue"}
        </button>
      </form>
    </div>
  );
}

/**
 * Only allow same-site paths like "/orders". Rejects "https://evil.com" and
 * protocol-relative "//evil.com" (and "/\evil.com", which browsers treat the
 * same), which would turn login into an open redirect.
 */
export function safeRedirect(from: string | null): string {
  if (!from || !from.startsWith("/") || /^\/[/\\]/.test(from)) return "/orders";
  return from;
}
