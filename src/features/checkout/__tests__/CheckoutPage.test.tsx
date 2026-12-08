// src/features/checkout/__tests__/CheckoutPage.test.tsx
import { describe, it, expect, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "@/test/mswServer";
import { renderWithProviders } from "@/test/renderWithProviders";
import { mockRouter } from "@/test/mockNavigation";
import { useCartStore } from "@/features/cart/store/useCartStore";
import { CheckoutPage } from "../pages/CheckoutPage";
import type { Product } from "@/features/catalog/schemas";

const mockProduct: Product = {
  id: "prod-1",
  title: "Wireless Mouse",
  description: "An ergonomic wireless mouse",
  price: 50,
  imageUrl: "https://example.com/mouse.png",
  category: "accessories",
  rating: 4.8,
  stock: 10,
};

describe("Checkout Module", () => {
  beforeEach(() => {
    useCartStore.getState().addItem(mockProduct, 2);
  });

  it("displays Zod validation errors when submitting empty required fields", async () => {
    const user = userEvent.setup();
    renderWithProviders(<CheckoutPage />, { initialEntries: ["/checkout"] });

    const submitBtn = screen.getByRole("button", { name: /place order/i });
    await user.click(submitBtn);

    expect(
      await screen.findByText(/full name must be at least 2 characters/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument();
  });

  it("submits valid checkout form with Idempotency-Key header and clears cart on success", async () => {
    const user = userEvent.setup();
    let capturedIdempotencyKey: string | null = null;

    server.use(
      http.post("*/api/orders", async ({ request }) => {
        capturedIdempotencyKey = request.headers.get("Idempotency-Key");
        return HttpResponse.json(
          {
            id: "ord-999",
            status: "processing",
            total: 100,
            createdAt: new Date().toISOString(),
            items: [],
          },
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<CheckoutPage />, { initialEntries: ["/checkout"] });

    await user.type(screen.getByLabelText(/full name/i), "Mohit Dhiman");
    await user.type(screen.getByLabelText(/email/i), "mohit@example.com");
    await user.type(
      screen.getByLabelText(/street address/i),
      "Sector 67, Mohali, Punjab",
    );
    await user.type(screen.getByLabelText(/city/i), "Mohali");
    await user.type(screen.getByLabelText(/postal code/i), "160067");

    await user.click(screen.getByRole("button", { name: /place order/i }));

    await waitFor(() => {
      expect(capturedIdempotencyKey).toBeTruthy();
      expect(useCartStore.getState().items).toHaveLength(0);
    });
    expect(mockRouter.push).toHaveBeenCalledWith("/orders");
  });

  it("shows an error alert and preserves cart items when the order API returns 500", async () => {
    const user = userEvent.setup();

    server.use(
      http.post("*/api/orders", () =>
        HttpResponse.json(
          { message: "Payment gateway timeout" },
          { status: 500 },
        ),
      ),
    );

    renderWithProviders(<CheckoutPage />, { initialEntries: ["/checkout"] });

    await user.type(screen.getByLabelText(/full name/i), "Mohit Dhiman");
    await user.type(screen.getByLabelText(/email/i), "mohit@example.com");
    await user.type(
      screen.getByLabelText(/street address/i),
      "Sector 67, Mohali, Punjab",
    );
    await user.type(screen.getByLabelText(/city/i), "Mohali");
    await user.type(screen.getByLabelText(/postal code/i), "160067");

    await user.click(screen.getByRole("button", { name: /place order/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it("can add and remove delivery notes via field array", async () => {
    const user = userEvent.setup();
    renderWithProviders(<CheckoutPage />, { initialEntries: ["/checkout"] });

    // Add a delivery note
    const addBtn = screen.getByRole("button", { name: /add instruction/i });
    await user.click(addBtn);

    const noteInput = screen.getByPlaceholderText(
      /leave with building security/i,
    );
    expect(noteInput).toBeInTheDocument();

    await user.type(noteInput, "Ring the bell twice");

    // Remove it
    const removeNoteBtn = screen.getByRole("button", {
      name: /remove instruction 1/i,
    });
    await user.click(removeNoteBtn);

    expect(
      screen.queryByPlaceholderText(/leave with building security/i),
    ).not.toBeInTheDocument();
  });
});
