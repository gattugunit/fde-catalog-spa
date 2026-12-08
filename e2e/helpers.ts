// Shared E2E steps.
import { expect, type Page } from "@playwright/test";

/** The mock API's demo account (src/data/catalog.ts). */
export const DEMO = { email: "mohit@fde.dev", password: "fde-demo-2026" };

/** Fills and submits the sign-in form on the current /login page. */
export async function submitLogin(page: Page) {
  await page.getByLabel("Email").fill(DEMO.email);
  await page.getByLabel("Password").fill(DEMO.password);
  await page.getByRole("button", { name: /sign in & continue/i }).click();
}

/** Signs in from scratch and lands on /orders. */
export async function signIn(page: Page) {
  await page.goto("/login?from=%2Forders");
  await submitLogin(page);
  await expect(page.getByRole("heading", { name: "My Orders" })).toBeVisible();
}
