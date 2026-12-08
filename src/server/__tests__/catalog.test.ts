// Server data access switches from mock data to the real backend when
// API_BASE_URL is set, without the pages changing.
import { describe, it, expect, vi, afterEach } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "@/test/mswServer";
import { PRODUCTS } from "@/mocks/db";
import { getProductById, getProducts } from "../catalog";

const BACKEND = "https://backend.example.test/v1";

function recordBackendCalls() {
  const urls: string[] = [];
  server.events.on("request:start", ({ request }) => {
    if (request.url.startsWith(BACKEND)) urls.push(request.url);
  });
  return urls;
}

describe("server catalog data access", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    server.events.removeAllListeners();
  });

  it("reads mock data when no backend is configured", async () => {
    vi.stubEnv("API_BASE_URL", "");
    const calls = recordBackendCalls();

    expect(await getProducts()).toHaveLength(PRODUCTS.length);
    expect(await getProductById("missing")).toBeUndefined();
    expect(calls).toHaveLength(0);
  });

  it("fetches from the backend when API_BASE_URL is set", async () => {
    vi.stubEnv("API_BASE_URL", BACKEND);
    const calls = recordBackendCalls();

    const products = await getProducts();
    const sony = await getProductById("prod-2");

    expect(products).toHaveLength(PRODUCTS.length);
    expect(sony?.title).toBe("Sony WH-1000XM5 ANC Headphones");
    expect(calls).toEqual([
      `${BACKEND}/products`,
      `${BACKEND}/products/prod-2`,
    ]);
  });

  it("maps a backend 404 to undefined so the page can call notFound()", async () => {
    vi.stubEnv("API_BASE_URL", BACKEND);
    expect(await getProductById("missing")).toBeUndefined();
  });

  it("fails loudly on backend errors and contract violations", async () => {
    vi.stubEnv("API_BASE_URL", BACKEND);
    server.use(
      http.get(
        `${BACKEND}/products`,
        () => new HttpResponse(null, { status: 502 }),
      ),
      http.get(`${BACKEND}/products/:id`, () => HttpResponse.json({ id: 1 })),
    );

    await expect(getProducts()).rejects.toThrow(
      "GET /products failed with 502",
    );
    await expect(getProductById("prod-1")).rejects.toThrow();
  });
});
