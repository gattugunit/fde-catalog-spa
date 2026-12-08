// The service layer's error normalisation: whatever goes wrong, callers get
// an ApiError with a message for people and a code for code.
import { describe, it, expect, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "@/test/mswServer";
import { ApiError, setAuthToken } from "@/api/client";
import { issueAccessToken } from "@/lib/tokens";
import { productsService } from "../products.service";
import { ordersService } from "../orders.service";
import { authService } from "../auth.service";
import { PRODUCTS } from "@/mocks/db";

describe("services", () => {
  it("returns data that matches the contract", async () => {
    const products = await productsService.list();
    expect(products).toHaveLength(PRODUCTS.length);
    await expect(productsService.getById("prod-2")).resolves.toMatchObject({
      title: "Sony WH-1000XM5 ANC Headphones",
    });
  });

  it("turns a response that breaks the contract into invalid_response", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(
      http.get("*/api/products", () =>
        HttpResponse.json([{ id: 1, name: "renamed field" }]),
      ),
    );

    await expect(productsService.list()).rejects.toMatchObject({
      name: "ApiError",
      code: "invalid_response",
      message: "The server sent an unexpected response.",
    });
  });

  it("turns an unreachable server into network_error", async () => {
    server.use(http.get("*/api/products", () => HttpResponse.error()));

    const error = await productsService.list().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, code: "network_error" });
  });

  it("passes the API's own error code and message through", async () => {
    await expect(productsService.getById("nope")).rejects.toMatchObject({
      status: 404,
      code: "not_found",
      message: "Product not found",
    });
  });

  it("keeps field-level issues for validation errors", async () => {
    setAuthToken(issueAccessToken().accessToken);
    const error = await ordersService
      .create({ items: [], total: -1 }, "key-1")
      .catch((e: unknown) => e);

    expect(error).toMatchObject({ status: 400, code: "validation_failed" });
    expect((error as ApiError).issues).toHaveProperty("properties.total");
  });

  it("rejects wrong credentials with invalid_credentials", async () => {
    await expect(
      authService.login({ email: "mohit@fde.dev", password: "nope-nope" }),
    ).rejects.toMatchObject({ status: 401, code: "invalid_credentials" });
  });
});
