// playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

const PORT = 3000;
const isCI = !!process.env.CI;
// Point the suite at an already-deployed app (e.g. a Vercel preview) instead
// of starting one: PLAYWRIGHT_BASE_URL=https://... npm run test:e2e
const remoteURL = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // A shared remote deployment is tested one browser at a time: parallel runs
  // make Vercel start several serverless instances, and the demo's in-memory
  // order store is per instance (see README, Known limitations).
  workers: remoteURL ? 1 : undefined,
  // Remote runs cross the public internet and can hit a stalled request;
  // retry like CI does. Traces are kept for any retried test.
  retries: isCI || remoteURL ? 2 : 0,
  // Allow for network latency and serverless cold starts when remote.
  expect: { timeout: remoteURL ? 15_000 : 5_000 },
  reporter: "html",
  use: {
    baseURL: remoteURL ?? `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: remoteURL
    ? undefined
    : {
        // CI tests the real production build (static pages, CSP headers, minified
        // JS). Locally, reuse `next dev` for a fast feedback loop.
        command: isCI
          ? `npm run build && npm run start -- -p ${PORT}`
          : `npm run dev -- -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !isCI,
        timeout: 180_000,
      },
});
