import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/renderWithProviders";
import { mockRouter } from "@/test/mockNavigation";
import { SESSION_KEY, saveTestSession } from "@/test/session";
import { DEMO_CREDENTIALS } from "@/data/catalog";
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

async function signIn(
  user: ReturnType<typeof userEvent.setup>,
  { email = DEMO_CREDENTIALS.email, password = DEMO_CREDENTIALS.password } = {},
) {
  if (email) await user.type(screen.getByLabelText("Email"), email);
  if (password) await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: /sign in & continue/i }));
}

describe("LoginPage", () => {
  it("signs in, stores the session and returns to ?from", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, {
      initialEntries: ["/login?from=%2Fcheckout"],
    });

    await signIn(user);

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

    await signIn(user);

    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith("/orders"),
    );
  });

  it("validates the form before calling the API", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });

    await signIn(user, { email: "not-an-email", password: "short" });

    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Password must be at least 8 characters"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it("shows the API's error for a wrong password and stays signed out", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });

    await signIn(user, { password: "wrong-password" });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Incorrect email or password",
    );
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(mockRouter.replace).not.toHaveBeenCalled();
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
