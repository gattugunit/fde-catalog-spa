/** A grey pulsing placeholder. Size it with className (h-4 w-24, etc.). */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded bg-slate-200 motion-reduce:animate-none ${className}`}
    />
  );
}

/**
 * Wraps skeleton placeholders with an accessible "loading" announcement:
 * screen readers hear the label, not a pile of empty boxes.
 */
export function LoadingRegion({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
