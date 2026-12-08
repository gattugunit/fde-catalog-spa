"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock } from "lucide-react";
import { ApiError } from "@/api/client";
import { LoginRequestSchema, type LoginRequest } from "@/api/contracts";
import { TextField } from "@/components/ui/TextField";
import { useAuth } from "./AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get("from"));

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({
    // The same schema the API validates with: one source of truth for rules
    resolver: zodResolver(LoginRequestSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (credentials: LoginRequest) => {
    try {
      await login(credentials);
      router.replace(redirectTo);
    } catch (error) {
      // "root" errors aren't tied to one field: shown above the button
      setError("root", {
        message:
          error instanceof ApiError
            ? error.message
            : "Sign-in failed. Please try again.",
      });
    }
  };

  return (
    <div className="mx-auto max-w-md py-12">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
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
              Sign in to check out and view your orders.
            </p>
          </div>
        </div>

        <TextField
          id="login-email"
          label="Email"
          type="email"
          autoComplete="username"
          error={errors.email?.message}
          {...register("email")}
        />
        <TextField
          id="login-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />

        {errors.root && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {errors.root.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSubmitting ? "Signing in..." : "Sign In & Continue"}
        </button>

        <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          Demo account (mock API): <strong>mohit@fde.dev</strong> /{" "}
          <strong>fde-demo-2026</strong>
        </p>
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
