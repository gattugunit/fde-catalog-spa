import type React from "react";
import { render, type RenderOptions } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setMockUrl } from "./mockNavigation";
import { AuthProvider } from "@/features/auth/AuthContext";

interface WrapperOptions extends Omit<RenderOptions, "wrapper"> {
  initialEntries?: string[];
}

export function renderWithProviders(
  ui: React.ReactElement,
  { initialEntries = ["/checkout"], ...options }: WrapperOptions = {},
) {
  // Same option name as React Router's MemoryRouter; drives the mocked
  // usePathname() / useSearchParams() from next/navigation.
  setMockUrl(initialEntries[0] ?? "/");

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
  }

  return {
    queryClient,
    ...render(ui, { wrapper: Wrapper, ...options }),
  };
}
