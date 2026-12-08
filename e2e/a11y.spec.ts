// e2e/a11y.spec.ts
// Automated WCAG 2.2 AA scan of every page and of the interactive states
// (validation errors, the confirm dialog, toasts) with axe-core in a real
// browser. Automated checks find roughly a third of accessibility issues;
// keyboard and screen-reader passes by a human still matter.
import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";
import { signIn } from "./helpers";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    // Next's dev overlay isn't part of the app
    .exclude("nextjs-portal")
    .analyze();

  // Readable failure: rule, impact and the offending elements
  const summary = violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    targets: v.nodes.map((n) => n.target.join(" ")).slice(0, 5),
  }));
  expect(summary).toEqual([]);
}

async function addMouseToCart(page: Page) {
  await page.goto("/");
  await page
    .getByRole("article")
    .filter({ hasText: "Logitech MX Master 3S" })
    .getByRole("button", { name: /^add$/i })
    .click();
  await expect(page.getByRole("link", { name: "Shopping cart" })).toContainText(
    "Cart (1)",
  );
}

test.describe("accessibility (axe, WCAG 2.2 AA)", () => {
  for (const [name, path, ready] of [
    ["catalog", "/", "heading:FDE Gear & Hardware Catalog"],
    [
      "product detail",
      "/products/prod-2",
      "heading:Sony WH-1000XM5 ANC Headphones",
    ],
    ["empty cart", "/cart", "heading:Your cart is empty"],
    ["login", "/login", "heading:Sign in required"],
    ["checkout guard", "/checkout", "heading:Sign in required"],
    ["performance demo", "/perf-demo", "heading:Virtualisation Demo"],
    ["not found", "/does-not-exist", "heading:404"],
  ] as const) {
    test(`${name} page`, async ({ page }) => {
      await page.goto(path);
      const [, heading] = ready.split(":");
      await expect(
        page.getByRole("heading", { name: new RegExp(heading!, "i") }).first(),
      ).toBeVisible();
      await expectNoViolations(page);
    });
  }

  test("cart and checkout with validation errors", async ({ page }) => {
    await addMouseToCart(page);
    await page.goto("/cart");
    await expect(
      page.getByRole("heading", { name: "Your Cart" }),
    ).toBeVisible();
    await expectNoViolations(page);

    await signIn(page);
    await page.goto("/checkout");
    await expect(page.getByLabel("Email Address")).toHaveValue("mohit@fde.dev");
    await page.getByLabel("Email Address").fill("not-an-email");
    await page.getByRole("button", { name: /place order/i }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
    await expectNoViolations(page);
  });

  test("orders table, cancel dialog and toast", async ({ page }) => {
    await addMouseToCart(page);
    await signIn(page);

    // Place an order so there's one that can be cancelled
    // A full page load, then the session is read: details are still filled in
    await page.goto("/checkout");
    await expect(page.getByLabel("Email Address")).toHaveValue("mohit@fde.dev");
    await page.getByLabel("Full Name").fill("Test Customer");
    await page.getByLabel("Street Address").fill("221B Baker Street");
    await page.getByLabel("City").fill("London");
    await page.getByLabel("Postal Code").fill("160067");
    await page.getByRole("button", { name: /place order/i }).click();
    await expect(page).toHaveURL(/\/orders$/);
    await expect(
      page.getByRole("status").filter({ hasText: /placed/ }),
    ).toBeVisible();
    await expectNoViolations(page);

    const newest = page.getByRole("table").getByRole("row").nth(1);
    await newest.getByRole("button", { name: /cancel order/i }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Keep order" }),
    ).toBeFocused();
    await expectNoViolations(page);

    await dialog.getByRole("button", { name: "Cancel order" }).click();
    await expect(newest).toContainText("cancelled");
    await expect(page.getByText(/cancelled$/).first()).toBeVisible();
    await expectNoViolations(page);
  });
});
