import { useCallback, useMemo, useSyncExternalStore } from "react";

// Fired on same-tab writes; the native "storage" event only fires in OTHER tabs.
const LOCAL_EVENT = "local-storage";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(LOCAL_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(LOCAL_EVENT, onChange);
  };
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // Private mode / storage disabled
  }
}

/**
 * SSR-safe localStorage state.
 *
 * useSyncExternalStore renders `getServerSnapshot` (null → initialValue) on the
 * server AND during hydration, then switches to the real stored value. That
 * avoids hydration mismatches without a setState-in-useEffect round trip.
 */
export function useLocalStorage<T>(key: string, initialValue: T) {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  );

  const value = useMemo<T>(() => {
    if (raw === null) return initialValue;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return initialValue;
    }
  }, [raw, initialValue]);

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prevRaw = readRaw(key);
      const prev = prevRaw === null ? initialValue : (JSON.parse(prevRaw) as T);
      const valueToStore = next instanceof Function ? next(prev) : next;
      try {
        if (valueToStore === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, JSON.stringify(valueToStore));
      } catch (error) {
        console.error("Failed to save to localStorage:", error);
      }
      window.dispatchEvent(new Event(LOCAL_EVENT));
    },
    [key, initialValue],
  );

  return [value, setValue] as const;
}

/** true on the client after hydration, false on the server and during hydration. */
export function useIsHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
