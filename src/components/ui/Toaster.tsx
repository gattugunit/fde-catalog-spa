"use client";

import { CheckCircle2, X, XCircle } from "lucide-react";
import { Portal } from "./Portal";
import { useToastStore, type Toast } from "./toast";

/**
 * Mounted once (in <Providers>). The two live regions are always in the DOM,
 * so screen readers are already watching them when a toast is inserted:
 *   - polite   (role="status"): success, read when the user is idle
 *   - assertive (role="alert"): errors, read immediately
 */
export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const successes = toasts.filter((t) => t.kind === "success");
  const errors = toasts.filter((t) => t.kind === "error");

  return (
    <Portal>
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2">
        <div role="alert" className="flex flex-col gap-2">
          {errors.map((t) => (
            <ToastItem key={t.id} toast={t} />
          ))}
        </div>
        <div role="status" className="flex flex-col gap-2">
          {successes.map((t) => (
            <ToastItem key={t.id} toast={t} />
          ))}
        </div>
      </div>
    </Portal>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToastStore((s) => s.dismiss);
  const isError = toast.kind === "error";
  const Icon = isError ? XCircle : CheckCircle2;

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-4 text-sm shadow-lg ${
        isError
          ? "border-red-200 text-red-800"
          : "border-emerald-200 text-emerald-800"
      }`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="flex-1">{toast.message}</p>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        aria-label="Dismiss notification"
        className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
