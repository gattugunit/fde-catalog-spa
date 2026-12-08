// src/test/mockNavigation.ts
// Test double for "next/navigation". Next's real hooks need the App Router
// runtime, which doesn't exist in Vitest/jsdom. setup.ts swaps the module for
// this one; tests set the current URL with setMockUrl() (renderWithProviders
// does it from `initialEntries`) and assert on mockRouter.push/replace.
import { vi } from "vitest";

export const mockRouter = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

const state = { url: new URL("http://localhost/") };

export function setMockUrl(path: string) {
  state.url = new URL(path, "http://localhost");
}

export function resetMockNavigation() {
  setMockUrl("/");
  for (const fn of Object.values(mockRouter)) fn.mockReset();
}

/** Thrown by notFound(), like Next does, so tests can assert on it. */
export class NotFoundError extends Error {
  constructor() {
    super("NEXT_NOT_FOUND");
  }
}

export const nextNavigationModule = {
  useRouter: () => mockRouter,
  usePathname: () => state.url.pathname,
  useSearchParams: () => state.url.searchParams,
  useParams: () => ({}),
  notFound: () => {
    throw new NotFoundError();
  },
  redirect: (to: string) => {
    throw new Error(`NEXT_REDIRECT ${to}`);
  },
};
