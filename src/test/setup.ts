import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { server } from "./mswServer";
import { resetMockNavigation } from "./mockNavigation";
import { useCartStore } from "@/features/cart/store/useCartStore";
import { resetOrders } from "@/data/catalog";
import { useToastStore } from "@/components/ui/toast";
import { setAuthToken } from "@/api/client";

// Replace Next's router hooks for every test file (see mockNavigation.ts).
vi.mock("next/navigation", async () => {
  const { nextNavigationModule } = await import("./mockNavigation");
  return nextNavigationModule;
});

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

afterEach(() => {
  server.resetHandlers();
  cleanup();
  localStorage.clear();
  // Clear persisted snapshot too, so `persist` can't rehydrate stale items
  useCartStore.persist.clearStorage();
  useCartStore.setState({ items: [] });
  resetOrders(); // Orders created by one test must not leak into the next
  resetMockNavigation();
  useToastStore.setState({ toasts: [] });
  setAuthToken(null); // The Axios module keeps the token in memory
});

afterAll(() => server.close());
