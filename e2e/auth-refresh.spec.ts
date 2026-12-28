// e2e/auth-refresh.spec.ts
// The real refresh flow, with a real httpOnly cookie (unit tests can't cover it).
import { test, expect } from "@playwright/test";
import { submitLogin } from "./helpers";

const SESSION_KEY = "fde_auth_session";

test("an expired access token is refreshed via the httpOnly cookie", async ({
  page,
  context,
}) => {
  await page.goto("/login?from=%2Forders");
  await submitLogin(page);
  await expect(page.getByRole("heading", { name: "My Orders" })).toBeVisible();

  // The refresh token is a cookie JavaScript can't read
  const refreshCookie = (await context.cookies()).find(
    (c) => c.name === "fde_refresh",
  );
  // Scoped to the auth endpoints: /api/auth (mock) or /v1/auth (Express API)
  expect(refreshCookie).toMatchObject({ httpOnly: true, sameSite: "Strict" });
  expect(refreshCookie?.path).toMatch(/\/auth$/);
  expect(await page.evaluate(() => document.cookie)).not.toContain(
    "fde_refresh",
  );

  // Simulate time passing: swap in an access token that expired yesterday
  const expired = `fde-access.${Date.now() - 86_400_000}.e2e`;
  await page.evaluate(
    ([key, token]) => {
      const session = JSON.parse(localStorage.getItem(key!)!);
      localStorage.setItem(
        key!,
        JSON.stringify({ ...session, accessToken: token }),
      );
    },
    [SESSION_KEY, expired],
  );

  const refreshed = page.waitForResponse(
    (r) => r.url().endsWith("/auth/refresh") && r.status() === 200,
  );
  await page.reload();
  await refreshed;

  // Still signed in, orders loaded, and the new token was saved
  await expect(page.getByRole("heading", { name: "My Orders" })).toBeVisible();
  await expect(page.getByRole("table").getByRole("row").nth(1)).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).accessToken as string,
    SESSION_KEY,
  );
  expect(saved).not.toBe(expired);

  // Logging out clears the cookie on the server
  await page.getByRole("button", { name: "Logout" }).click();
  await expect
    .poll(async () =>
      (await context.cookies()).some((c) => c.name === "fde_refresh"),
    )
    .toBe(false);
});

test("without a refresh cookie, an expired session sends the user to sign in", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate((key) => {
    localStorage.setItem(
      key,
      JSON.stringify({
        accessToken: `fde-access.${Date.now() - 86_400_000}.e2e`,
        user: { id: "u-1", name: "Mohit", email: "mohit@fde.dev" },
      }),
    );
  }, SESSION_KEY);

  await page.goto("/orders");
  await expect(page).toHaveURL(/\/login\?from=%2Forders$/);
});
