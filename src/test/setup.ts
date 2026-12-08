import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./mswServer";
import { useCartStore } from "@/features/cart/useCartStore";

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

afterEach(() => {
  server.resetHandlers();
  cleanup();
  localStorage.clear();
  // Clear persisted snapshot too, so `persist` can't rehydrate stale items
  useCartStore.persist.clearStorage();
  useCartStore.setState({ items: [] });
});

afterAll(() => server.close());
