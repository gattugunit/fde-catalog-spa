import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/renderWithProviders";
import { mockRouter } from "@/test/mockNavigation";
import { SESSION_KEY, saveTestSession } from "@/test/session";
import { LoginPage, safeRedirect } from "@/features/auth/LoginPage";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";

const saveSession = () => void saveTestSession();

describe("safeRedirect (open-redirect protection)", () => {
  it.each([
    ["/orders", "/orders"],
    ["/products/prod-1?tab=specs", "/products/prod-1?tab=specs"],
    [null, "/orders"],
    ["", "/orders"],
    ["https://evil.example", "/orders"],
    ["//evil.example", "/orders"],
    ["/\\evil.example", "/orders"],
    ["javascript:alert(1)", "/orders"],
  ])("safeRedirect(%j) → %s", (input, expected) => {
    expect(safeRedirect(input)).toBe(expected);
  });
});

describe("LoginPage", () => {
  it("signs in, stores the session and returns to ?from", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, {
      initialEntries: ["/login?from=%2Fcheckout"],
    });

    await user.click(
      screen.getByRole("button", { name: /sign in & continue/i }),
    );

    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith("/checkout"),
    );
    expect(JSON.parse(localStorage.getItem(SESSION_KEY) ?? "{}")).toMatchObject(
      {
        accessToken: expect.stringMatching(/^fde-access\./),
        user: { name: "Mohit" },
      },
    );
  });

  it("ignores an off-site ?from and falls back to /orders", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, {
      initialEntries: ["/login?from=https://evil.example"],
    });

    await user.click(
      screen.getByRole("button", { name: /sign in & continue/i }),
    );

    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith("/orders"),
    );
  });
});

describe("ProtectedRoute", () => {
  it("redirects a guest to /login with the current path in ?from", async () => {
    renderWithProviders(
      <ProtectedRoute>
        <p>Secret orders</p>
      </ProtectedRoute>,
      { initialEntries: ["/orders"] },
    );

    expect(screen.queryByText("Secret orders")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/checking/i);
    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith("/login?from=%2Forders"),
    );
  });

  it("renders the page for a signed-in user", () => {
    saveSession();
    renderWithProviders(
      <ProtectedRoute>
        <p>Secret orders</p>
      </ProtectedRoute>,
      { initialEntries: ["/orders"] },
    );

    expect(screen.getByText("Secret orders")).toBeInTheDocument();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
});
