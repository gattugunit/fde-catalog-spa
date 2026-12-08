// Custom hooks tested in isolation with renderHook (no component needed).
import { describe, it, expect, vi, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useDebounce } from "@/hooks/useDebounce";
import { useIsHydrated, useLocalStorage } from "@/hooks/useLocalStorage";

describe("useDebounce", () => {
  afterEach(() => vi.useRealTimers());

  it("only publishes the latest value after the delay", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 250),
      { initialProps: { value: "a" } },
    );
    expect(result.current).toBe("a");

    rerender({ value: "ab" });
    act(() => vi.advanceTimersByTime(200));
    rerender({ value: "abc" }); // Restarts the timer: "ab" is never published
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe("a");

    act(() => vi.advanceTimersByTime(50));
    expect(result.current).toBe("abc");
  });
});

describe("useLocalStorage", () => {
  it("returns the initial value when nothing is stored", () => {
    const { result } = renderHook(() => useLocalStorage("k", 1));
    expect(result.current[0]).toBe(1);
  });

  it("reads an existing stored value", () => {
    localStorage.setItem("k", JSON.stringify({ n: 5 }));
    const { result } = renderHook(() => useLocalStorage("k", { n: 0 }));
    expect(result.current[0]).toEqual({ n: 5 });
  });

  it("writes values and supports functional updates", () => {
    const { result } = renderHook(() => useLocalStorage("count", 0));

    act(() => result.current[1](3));
    expect(result.current[0]).toBe(3);
    act(() => result.current[1]((prev) => prev + 1));
    expect(result.current[0]).toBe(4);
    expect(localStorage.getItem("count")).toBe("4");
  });

  it("removes the key when set to null", () => {
    localStorage.setItem("session", JSON.stringify({ token: "t" }));
    const { result } = renderHook(() =>
      useLocalStorage<{ token: string } | null>("session", null),
    );
    act(() => result.current[1](null));
    expect(result.current[0]).toBeNull();
    expect(localStorage.getItem("session")).toBeNull();
  });

  it("keeps two hooks on the same key in sync", () => {
    const a = renderHook(() => useLocalStorage("shared", "x"));
    const b = renderHook(() => useLocalStorage("shared", "x"));

    act(() => a.result.current[1]("y"));
    expect(b.result.current[0]).toBe("y");
  });

  it("falls back to the initial value on corrupt JSON", () => {
    localStorage.setItem("bad", "{not json");
    const { result } = renderHook(() => useLocalStorage("bad", "fallback"));
    expect(result.current[0]).toBe("fallback");
  });
});

describe("useIsHydrated", () => {
  it("is true once rendered on the client", () => {
    const { result } = renderHook(() => useIsHydrated());
    expect(result.current).toBe(true);
  });
});
