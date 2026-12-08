// Tests the SSG product route the way Next uses it: call the build-time
// functions directly, then render the async Server Component's output.
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useCartStore } from "@/features/cart/store/useCartStore";
import { NotFoundError } from "@/test/mockNavigation";
import { PRODUCTS } from "@/mocks/db";
import ProductPage, {
  generateMetadata,
  generateStaticParams,
} from "@/app/(shop)/products/[id]/page";

const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe("/products/[id] (SSG + Server Component)", () => {
  it("pre-renders one static page per product", async () => {
    expect(await generateStaticParams()).toEqual(
      PRODUCTS.map((p) => ({ id: p.id })),
    );
  });

  it("builds per-product SEO metadata", async () => {
    const meta = await generateMetadata(params("prod-4"));
    expect(meta.title).toBe("Logitech MX Master 3S");
    expect(meta.description).toMatch(/ergonomic wireless mouse/i);
    expect(meta.openGraph?.images).toEqual([
      { url: expect.stringContaining("images.unsplash.com") },
    ]);
  });

  it("returns 'not found' metadata for an unknown id", async () => {
    expect((await generateMetadata(params("nope"))).title).toBe(
      "Product not found",
    );
  });

  it("renders product details from the server, with a working client button", async () => {
    const user = userEvent.setup();
    render(await ProductPage(params("prod-2")));

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Sony WH-1000XM5 ANC Headphones",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("$349")).toBeInTheDocument();
    expect(screen.getByText(/8 units ready to ship/i)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /sony/i })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to catalog/i }),
    ).toHaveAttribute("href", "/");

    const add = screen.getByRole("button", { name: /add to cart/i });
    await user.click(add);
    await user.click(add);

    expect(screen.getByRole("status")).toHaveTextContent("2 in your cart");
    expect(useCartStore.getState().items).toEqual([
      expect.objectContaining({
        product: expect.objectContaining({ id: "prod-2" }),
        quantity: 2,
      }),
    ]);
  });

  it("disables Add to Cart once the stock limit is in the cart", async () => {
    const user = userEvent.setup();
    render(await ProductPage(params("prod-3"))); // stock: 5

    const add = screen.getByRole("button", { name: /add to cart/i });
    for (let i = 0; i < 5; i++) await user.click(add);

    expect(add).toBeDisabled();
    expect(useCartStore.getState().items[0]?.quantity).toBe(5);
  });

  it("warns when stock is low", async () => {
    render(await ProductPage(params("prod-3"))); // stock: 5
    expect(screen.getByText("Only 5 left in stock")).toBeInTheDocument();
  });

  it("shows a sold-out product as out of stock with a disabled button", async () => {
    const soldOut = PRODUCTS.find((p) => p.stock === 0)!;
    render(await ProductPage(params(soldOut.id)));

    expect(screen.getByText("Out of stock")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();
  });

  it("calls notFound() for an unknown product (Next renders the 404 page)", async () => {
    await expect(ProductPage(params("does-not-exist"))).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});
