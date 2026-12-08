// e2e/checkout-flow.spec.ts
//
// Critical user journey against the real app: `next dev` locally, the
// production build in CI, or a deployed URL via PLAYWRIGHT_BASE_URL. The mock
// API is served by Next Route Handlers. Each test gets a fresh browser
// context, so localStorage (auth session, persisted cart) starts clean.
import { test, expect, type Page } from "@playwright/test";
import { submitLogin } from "./helpers";

const MOUSE = "Logitech MX Master 3S"; // $99, from src/data/catalog.ts

function cartLink(page: Page) {
  return page.getByRole("link", { name: "Shopping cart" });
}

function productCard(page: Page, title: string) {
  return page.getByRole("article").filter({
    has: page.getByRole("img", { name: title }),
  });
}

test("happy path: sign in, add to cart, check out, see the order in history", async ({
  page,
}) => {
  await test.step("protected route redirects a guest to sign in", async () => {
    await page.goto("/orders");
    await expect(page).toHaveURL(/\/login\?from=%2Forders$/);
    await expect(
      page.getByRole("heading", { name: /sign in required/i }),
    ).toBeVisible();
  });

  await test.step("sign in returns to the originally requested page", async () => {
    await submitLogin(page);
    await expect(page).toHaveURL(/\/orders$/);
    await expect(
      page.getByRole("heading", { name: "My Orders" }),
    ).toBeVisible();
    // The seeded order exists. Use the table filter rather than assuming it
    // is on page 1: on a long-lived deployment (e.g. a Vercel preview) the
    // in-memory store keeps orders from earlier runs.
    const filter = page.getByRole("searchbox", { name: "Filter orders" });
    await filter.fill("ORD-9041");
    await expect(page.getByRole("row", { name: /ORD-9041/ })).toBeVisible();
    await filter.clear();
    await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();
  });

  await test.step("browse and search the catalog", async () => {
    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Catalog" })
      .click();
    await expect(
      page.getByRole("heading", { name: /fde gear & hardware catalog/i }),
    ).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(32);

    await page
      .getByRole("searchbox", { name: /search products/i })
      .fill("logitech");
    await expect(page.getByRole("article")).toHaveCount(1);
  });

  await test.step("add two units to the cart", async () => {
    const card = productCard(page, MOUSE);
    await card.getByRole("button", { name: /^add$/i }).click();
    await card
      .getByRole("button", { name: `Increase quantity of ${MOUSE}` })
      .click();

    await expect(
      card.getByRole("group", { name: `Quantity controls for ${MOUSE}` }),
    ).toContainText("2");
    await expect(cartLink(page)).toContainText("Cart (2)");
  });

  await test.step("review the cart", async () => {
    await cartLink(page).click();
    await expect(page).toHaveURL(/\/cart$/);
    await expect(
      page.getByRole("heading", { name: "Your Cart" }),
    ).toBeVisible();
    await expect(
      page.getByRole("listitem").filter({ hasText: MOUSE }),
    ).toContainText("$198.00");
    await expect(page.getByText("Total: $198.00")).toBeVisible();

    await page.getByRole("link", { name: /proceed to checkout/i }).click();
    await expect(page).toHaveURL(/\/checkout$/);
  });

  await test.step("fill shipping details and place the order", async () => {
    await expect(
      page.getByRole("heading", { name: /shipping & checkout/i }),
    ).toBeVisible();
    // Signed-in user's details are pre-filled from the session
    await expect(page.getByLabel("Email Address")).toHaveValue("mohit@fde.dev");

    await page.getByLabel("Full Name").fill("Test Customer");
    await page.getByLabel("Street Address").fill("221B Baker Street");
    await page.getByLabel("City").fill("London");
    await page.getByLabel("Postal Code").fill("160067");

    await page.getByRole("button", { name: /add instruction/i }).click();
    await page.getByLabel("Delivery instruction 1").fill("Leave at reception");

    await page.getByRole("button", { name: "Place Order ($198)" }).click();
  });

  await test.step("order confirmation: new order appears, cart is cleared", async () => {
    await expect(page).toHaveURL(/\/orders$/);

    // New orders are listed first (row 0 is the header). Checking the first
    // data row, not "any matching row", keeps this correct when earlier runs
    // have left identical orders behind.
    const newest = page.getByRole("table").getByRole("row").nth(1);
    await expect(newest).toContainText(`${MOUSE} (x2)`);
    await expect(newest).toContainText("processing");
    await expect(newest).toContainText("$198.00");

    await expect(cartLink(page)).toContainText("Cart (0)");
  });
});

test("checkout blocks submission and announces errors for invalid input", async ({
  page,
}) => {
  await page.goto("/");
  await productCard(page, MOUSE)
    .getByRole("button", { name: /^add$/i })
    .click();
  await page.goto("/checkout");
  // Checkout needs an account: a guest is sent to sign in, then returned
  await expect(page).toHaveURL(/\/login\?from=%2Fcheckout$/);
  await submitLogin(page);
  await expect(page).toHaveURL(/\/checkout$/);
  await page.getByLabel("Full Name").fill("");
  await page.getByLabel("Email Address").fill("");

  await page.getByLabel("Postal Code").fill("12ab");
  await page.getByRole("button", { name: /place order/i }).click();

  await expect(
    page.getByText("Full name must be at least 2 characters"),
  ).toBeVisible();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(
    page.getByText("Enter a valid 5 or 6 digit postal code"),
  ).toBeVisible();
  await expect(page.getByLabel("Postal Code")).toHaveAttribute(
    "aria-invalid",
    "true",
  );

  // Still on checkout, cart untouched
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(cartLink(page)).toContainText("Cart (1)");
});
