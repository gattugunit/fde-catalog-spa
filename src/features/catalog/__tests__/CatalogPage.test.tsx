// src/features/catalog/__tests__/CatalogPage.test.tsx
import { describe, it, expect, beforeEach } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { server } from "@/test/mswServer";
import { renderWithProviders } from "@/test/renderWithProviders";
import { useCartStore } from "@/features/cart/store/useCartStore";
import { CatalogPage } from "@/features/catalog/CatalogPage";
import { PRODUCTS } from "@/mocks/db";

// A fixed four-product fixture (the first four mock products), so sorting,
// filtering and count assertions don't change whenever the catalog grows.
const FIXTURE = PRODUCTS.slice(0, 4);
const KEYBOARD = "Keychron Q1 Pro Mechanical Keyboard";
const HEADPHONES = "Sony WH-1000XM5 ANC Headphones";
const DOCK = "CalDigit TS4 Thunderbolt 4 Dock";
const MOUSE = "Logitech MX Master 3S";

function renderCatalog() {
  const user = userEvent.setup();
  const utils = renderWithProviders(<CatalogPage />, { initialEntries: ["/"] });
  return { user, ...utils };
}

/** Waits for the MSW response, then returns every rendered product card. */
async function findProductCards() {
  return screen.findAllByRole("article");
}

/** Product titles in render order, read from each card's image alt text. */
function visibleTitles() {
  return screen
    .getAllByRole("article")
    .map((card) => within(card).getByRole("img").getAttribute("alt"));
}

function getCard(title: string) {
  const card = screen
    .getAllByRole("article")
    .find((el) => within(el).queryByRole("img", { name: title }));
  if (!card) throw new Error(`No product card for "${title}"`);
  return card;
}

describe("CatalogPage", () => {
  beforeEach(() => {
    server.use(
      http.get("*/products", async () => {
        await delay(300); // Same delay as the default handler: loading state is observable
        return HttpResponse.json(FIXTURE);
      }),
    );
  });

  describe("listing", () => {
    it("renders every product returned by the API", async () => {
      renderCatalog();

      // Nothing is rendered until the (delayed) MSW response resolves
      expect(screen.queryAllByRole("article")).toHaveLength(0);

      const cards = await findProductCards();
      expect(cards).toHaveLength(4);
      expect(visibleTitles()).toEqual([KEYBOARD, HEADPHONES, DOCK, MOUSE]);
      expect(
        screen.getByRole("heading", { level: 1, name: /catalog/i }),
      ).toBeInTheDocument();
    });

    it("links each card to its product detail page", async () => {
      renderCatalog();
      await findProductCards();

      const links = within(getCard(MOUSE)).getAllByRole("link");
      for (const link of links) {
        expect(link).toHaveAttribute("href", "/products/prod-4");
      }
    });
  });

  describe("search and filtering", () => {
    it("filters by title after the debounced search settles", async () => {
      const { user } = renderCatalog();
      await findProductCards();

      await user.type(
        screen.getByRole("searchbox", { name: /search products/i }),
        "logitech",
      );

      // findBy retries until the 250ms debounce has applied the filter
      expect(
        await screen.findByRole("img", { name: MOUSE }),
      ).toBeInTheDocument();
      await expect.poll(() => screen.getAllByRole("article")).toHaveLength(1);
    });

    it("matches on description text, case-insensitively", async () => {
      const { user } = renderCatalog();
      await findProductCards();

      await user.type(screen.getByRole("searchbox"), "MULTIPOINT");

      await expect.poll(visibleTitles).toEqual([HEADPHONES]);
    });

    it("filters by category and marks the active pill as pressed", async () => {
      const { user } = renderCatalog();
      await findProductCards();

      const group = screen.getByRole("group", { name: /filter by category/i });
      const audio = within(group).getByRole("button", { name: "audio" });
      const all = within(group).getByRole("button", { name: "all" });

      expect(all).toHaveAttribute("aria-pressed", "true");
      await user.click(audio);

      expect(audio).toHaveAttribute("aria-pressed", "true");
      expect(all).toHaveAttribute("aria-pressed", "false");
      expect(visibleTitles()).toEqual([HEADPHONES]);
    });

    it("combines search and category filters", async () => {
      const { user } = renderCatalog();
      await findProductCards();

      await user.click(screen.getByRole("button", { name: "workspace" }));
      await user.type(screen.getByRole("searchbox"), "sony");

      expect(
        await screen.findByText(/no products match your filters/i),
      ).toBeInTheDocument();
    });

    it("shows an empty state and restores the full list on Reset Filters", async () => {
      const { user } = renderCatalog();
      await findProductCards();

      await user.click(screen.getByRole("button", { name: "audio" }));
      await user.type(screen.getByRole("searchbox"), "does-not-exist");

      expect(
        await screen.findByText(/no products match your filters/i),
      ).toBeInTheDocument();
      expect(screen.queryAllByRole("article")).toHaveLength(0);

      await user.click(screen.getByRole("button", { name: /reset filters/i }));

      expect(screen.getByRole("searchbox")).toHaveValue("");
      expect(screen.getByRole("button", { name: "all" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect.poll(() => screen.getAllByRole("article")).toHaveLength(4);
    });
  });

  describe("sorting", () => {
    it.each([
      ["price-asc", [MOUSE, KEYBOARD, HEADPHONES, DOCK]],
      ["price-desc", [DOCK, HEADPHONES, KEYBOARD, MOUSE]],
      ["featured", [KEYBOARD, HEADPHONES, DOCK, MOUSE]],
    ])("orders products by %s", async (option, expected) => {
      const { user } = renderCatalog();
      await findProductCards();

      const sort = screen.getByRole("combobox", { name: /sort/i });
      // Move away from the default first so "featured" is a real transition
      await user.selectOptions(sort, "price-desc");
      await user.selectOptions(sort, option);

      expect(visibleTitles()).toEqual(expected);
    });
  });

  describe("cart interactions (Zustand)", () => {
    it("adds a product, then adjusts and removes it via quantity controls", async () => {
      const { user } = renderCatalog();
      await findProductCards();

      const card = getCard(KEYBOARD);
      await user.click(within(card).getByRole("button", { name: /^add$/i }));

      expect(useCartStore.getState().items).toEqual([
        expect.objectContaining({
          product: expect.objectContaining({ id: "prod-1" }),
          quantity: 1,
        }),
      ]);

      const controls = within(card).getByRole("group", {
        name: `Quantity controls for ${KEYBOARD}`,
      });
      await user.click(
        within(controls).getByRole("button", { name: /increase quantity/i }),
      );
      expect(controls).toHaveTextContent("2");
      expect(useCartStore.getState().items[0]?.quantity).toBe(2);

      const decrease = within(controls).getByRole("button", {
        name: /decrease quantity/i,
      });
      await user.click(decrease);
      await user.click(decrease);

      // Quantity 0 removes the line item and brings back the Add button
      expect(useCartStore.getState().items).toHaveLength(0);
      expect(
        within(card).getByRole("button", { name: /^add$/i }),
      ).toBeInTheDocument();
    });

    it("disables Increase once the stock limit is reached", async () => {
      const { user } = renderCatalog();
      await findProductCards();

      const card = getCard(DOCK); // stock: 5
      await user.click(within(card).getByRole("button", { name: /^add$/i }));
      const increase = within(card).getByRole("button", {
        name: /increase quantity/i,
      });
      for (let i = 0; i < 4; i++) await user.click(increase);

      expect(increase).toBeDisabled();
      expect(useCartStore.getState().items[0]?.quantity).toBe(5);
    });

    it("starts each test with an empty cart (state isolation)", async () => {
      // Previous tests added items; setup.ts must have reset the store
      expect(useCartStore.getState().items).toHaveLength(0);
      // `persist` re-writes the reset (empty) state, so no stale items remain
      const persisted = JSON.parse(
        localStorage.getItem("fde-cart-storage") ?? "{}",
      ) as { state?: { items?: unknown[] } };
      expect(persisted.state?.items ?? []).toHaveLength(0);

      renderCatalog();
      const cards = await findProductCards();
      for (const card of cards) {
        expect(
          within(card).getByRole("button", { name: /^add$/i }),
        ).toBeInTheDocument();
      }
    });
  });

  describe("error and empty API states", () => {
    it("shows the API error message in an alert", async () => {
      server.use(
        http.get("/api/products", () =>
          HttpResponse.json(
            { message: "Inventory service down" },
            { status: 500 },
          ),
        ),
      );
      renderCatalog();

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("Failed to load products");
      expect(alert).toHaveTextContent("Inventory service down");
      expect(screen.queryAllByRole("article")).toHaveLength(0);
    });

    it("recovers when Try Again succeeds after a failure", async () => {
      server.use(
        http.get(
          "/api/products",
          () => HttpResponse.json({ message: "Timeout" }, { status: 503 }),
          { once: true },
        ),
      );
      const { user } = renderCatalog();

      await user.click(
        await screen.findByRole("button", { name: /try again/i }),
      );

      // The one-time override is spent, so the default handler answers
      expect(await findProductCards()).toHaveLength(4);
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("treats a malformed payload as an error (Zod validation)", async () => {
      server.use(
        http.get("/api/products", () =>
          HttpResponse.json([{ id: "bad", title: 42 }]),
        ),
      );
      renderCatalog();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        /failed to load products/i,
      );
    });

    it("shows the empty state when the API returns no products", async () => {
      server.use(http.get("/api/products", () => HttpResponse.json([])));
      renderCatalog();

      expect(
        await screen.findByText(/no products match your filters/i),
      ).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("renders the full mock catalog, with sold-out items disabled", async () => {
      server.resetHandlers(); // Drop the fixture: back to the default handlers
      renderCatalog();

      expect(await findProductCards()).toHaveLength(PRODUCTS.length);

      const soldOut = PRODUCTS.filter((p) => p.stock === 0);
      expect(soldOut.length).toBeGreaterThan(0);
      for (const product of soldOut) {
        const button = within(getCard(product.title)).getByRole("button", {
          name: `${product.title} is sold out`,
        });
        expect(button).toBeDisabled();
      }
    });
  });
});
