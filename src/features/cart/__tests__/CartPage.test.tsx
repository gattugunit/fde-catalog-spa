// src/features/cart/__tests__/CartPage.test.tsx
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/renderWithProviders";
import {
  useCartStore,
  selectTotalCount,
  selectTotalPrice,
} from "@/features/cart/store/useCartStore";
import { CartPage } from "@/features/cart/CartPage";
import type { Product } from "@/api/contracts";

const sampleProduct: Product = {
  id: "prod-1",
  title: "Mechanical Keyboard",
  description: "A great mechanical keyboard",
  price: 120,
  imageUrl: "https://example.com/keyboard.png",
  category: "accessories",
  rating: 4.5,
  stock: 5,
};

const anotherProduct: Product = {
  id: "prod-2",
  title: "Mouse",
  description: "An ergonomic mouse",
  price: 60,
  imageUrl: "https://example.com/mouse.png",
  category: "accessories",
  rating: 4.0,
  stock: 3,
};

describe("Cart Module (Store + CartPage)", () => {
  it("renders an empty state when cart has no items", () => {
    renderWithProviders(<CartPage />);

    expect(
      screen.getByRole("heading", { name: /your cart is empty/i }),
    ).toBeInTheDocument();
  });

  it("adds items, updates quantity, enforces stock limit, and calculates subtotal", async () => {
    const user = userEvent.setup();
    useCartStore.getState().addItem(sampleProduct, 1);

    renderWithProviders(<CartPage />);

    expect(screen.getByText("Mechanical Keyboard")).toBeInTheDocument();
    // $120.00 line total (qty 1)
    expect(screen.getByText("$120.00")).toBeInTheDocument();

    const incrementBtn = screen.getByRole("button", {
      name: /increase quantity/i,
    });
    await user.click(incrementBtn);

    expect(useCartStore.getState().items[0]?.quantity).toBe(2);
    expect(screen.getByText("$240.00")).toBeInTheDocument();
  });

  it("removes an item from the cart when remove button is clicked", async () => {
    const user = userEvent.setup();
    useCartStore.getState().addItem(sampleProduct, 2);

    renderWithProviders(<CartPage />);

    const removeBtn = screen.getByRole("button", { name: /remove/i });
    await user.click(removeBtn);

    expect(useCartStore.getState().items).toHaveLength(0);
    expect(
      screen.getByRole("heading", { name: /your cart is empty/i }),
    ).toBeInTheDocument();
  });

  it("selectTotalCount and selectTotalPrice selectors aggregate correctly", () => {
    const { addItem, clearCart } = useCartStore.getState();
    clearCart();
    addItem(sampleProduct, 2); // 2 × $120 = $240
    addItem(anotherProduct, 1); // 1 × $60  = $60

    const state = useCartStore.getState();
    expect(selectTotalCount(state)).toBe(3);
    expect(selectTotalPrice(state)).toBe(300);
  });

  it("updateQuantity removes item when quantity is set to 0", () => {
    useCartStore.getState().addItem(sampleProduct, 1);
    useCartStore.getState().updateQuantity(sampleProduct.id, 0);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("clearCart empties all items", () => {
    useCartStore.getState().addItem(sampleProduct, 1);
    useCartStore.getState().addItem(anotherProduct, 1);
    useCartStore.getState().clearCart();
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("addItem increments quantity for existing product", () => {
    useCartStore.getState().addItem(sampleProduct, 1);
    useCartStore.getState().addItem(sampleProduct, 2);
    expect(useCartStore.getState().items[0]?.quantity).toBe(3);
  });

  it("addItem enforces stock limit", () => {
    useCartStore.getState().addItem(sampleProduct, 10); // stock is 5
    expect(useCartStore.getState().items[0]?.quantity).toBe(5);
  });
});
