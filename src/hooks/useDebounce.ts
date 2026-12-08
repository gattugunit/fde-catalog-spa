import { useState, useEffect } from "react";

export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    // Cleanup cancels the previous timer if `value` changes before `delayMs`
    return () => window.clearTimeout(timerId);
  }, [value, delayMs]);

  return debouncedValue;
}
