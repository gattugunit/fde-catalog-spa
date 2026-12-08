// e2e/responsive.spec.ts
// Every page must fit a 375px-wide phone: no sideways scrolling of the page.
// (Wide content like the orders table scrolls inside its own container.)
import { test, expect, type Page } from "@playwright/test";
import { signIn } from "./helpers";

test.use({ viewport: { width: 375, height: 812 } });

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, "page is wider than the screen").toBeLessThanOrEqual(0);
}

const publicPages = [
  ["/", /fde gear & hardware catalog/i],
  ["/products/prod-1", /keychron/i],
  ["/cart", /your cart is empty/i],
  ["/login", /sign in required/i],
] as const;

for (const [path, heading] of publicPages) {
  test(`${path} fits a phone screen`, async ({ page }) => {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: heading }).first(),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
}

test("signed-in pages fit a phone screen", async ({ page }) => {
  await signIn(page); // lands on /orders
  await expect(page.getByRole("table")).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await page.goto("/");
  await page
    .getByRole("article")
    .filter({ hasText: "Logitech MX Master 3S" })
    .getByRole("button", { name: /^add$/i })
    .click();
  await page.goto("/checkout");
  await expect(
    page.getByRole("heading", { name: /shipping & checkout/i }),
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
