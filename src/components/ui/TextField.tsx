import type { ComponentProps } from "react";

type TextFieldProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  /** Validation message; also marks the input aria-invalid. */
  error?: string;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
};

/**
 * Label + input + error message, wired for assistive tech: the label is
 * linked by htmlFor, the error by aria-describedby, and invalid inputs get
 * aria-invalid. Works with react-hook-form: {...register("email")} passes
 * name, onChange, onBlur and ref straight through (React 19 refs are props).
 */
export function TextField({
  id,
  label,
  error,
  hideLabel = false,
  className = "",
  ...inputProps
}: TextFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={
          hideLabel ? "sr-only" : "block text-sm font-medium text-slate-700"
        }
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded-lg border px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none ${
          hideLabel ? "" : "mt-1"
        } ${error ? "border-red-400" : "border-slate-300"}`}
        {...inputProps}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
