// src/features/catalog/__tests__/ProductDetailPage.test.tsx
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { renderWithProviders } from "@/test/renderWithProviders";
import { useCartStore } from "@/features/cart/useCartStore";
import { ProductDetailPage } from "../ProductDetailPage";

function renderDetail(productId: string) {
  const user = userEvent.setup();
  renderWithProviders(
    <Routes>
      <Route path="/products/:productId" element={<ProductDetailPage />} />
    </Routes>,
    { initialEntries: [`/products/${productId}`] },
  );
  return { user };
}

describe("ProductDetailPage", () => {
  it("loads the product from the route param and adds it to the cart", async () => {
    const { user } = renderDetail("prod-2");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Sony WH-1000XM5 ANC Headphones",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("$349")).toBeInTheDocument();
    expect(screen.getByText(/8 units ready to ship/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to catalog/i }),
    ).toHaveAttribute("href", "/");

    await user.click(screen.getByRole("button", { name: /add to cart/i }));
    await user.click(screen.getByRole("button", { name: /add to cart/i }));

    expect(useCartStore.getState().items).toEqual([
      expect.objectContaining({
        product: expect.objectContaining({ id: "prod-2" }),
        quantity: 2,
      }),
    ]);
  });

  it("shows a not-found alert when the API returns 404", async () => {
    renderDetail("does-not-exist");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/product not found/i);
    expect(
      screen.queryByRole("button", { name: /add to cart/i }),
    ).not.toBeInTheDocument();
  });
});
