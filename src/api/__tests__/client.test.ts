// src/api/__tests__/client.test.ts
// The Axios interceptor: refresh an expired access token once, then retry.
import { describe, it, expect, vi, afterEach } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "@/test/mswServer";
import { expiredAccessToken } from "@/test/session";
import { issueAccessToken } from "@/lib/tokens";
import {
  ApiError,
  apiClient,
  onAccessTokenRefreshed,
  setAuthToken,
} from "@/api/client";

function countRequests(path: string) {
  const urls: string[] = [];
  server.events.on("request:start", ({ request }) => {
    if (new URL(request.url).pathname === path) urls.push(request.url);
  });
  return urls;
}

describe("apiClient token refresh", () => {
  afterEach(() => server.events.removeAllListeners());

  it("refreshes an expired token, retries the request and reports the new token", async () => {
    setAuthToken(expiredAccessToken());
    const refreshes = countRequests("/api/auth/refresh");
    const onRefreshed = vi.fn();
    const unsubscribe = onAccessTokenRefreshed(onRefreshed);

    const { data } = await apiClient.get("/orders");

    expect(data.items[0].id).toBe("ORD-9041"); // the retried request succeeded
    expect(refreshes).toHaveLength(1);
    expect(onRefreshed).toHaveBeenCalledWith(
      expect.stringMatching(/^fde-access\./),
    );
    unsubscribe();
  });

  it("makes ONE refresh call for many requests that fail together", async () => {
    setAuthToken(expiredAccessToken());
    const refreshes = countRequests("/api/auth/refresh");
    const orderCalls = countRequests("/api/orders");

    const results = await Promise.all([
      apiClient.get("/orders"),
      apiClient.get("/orders"),
      apiClient.get("/orders"),
    ]);

    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(refreshes).toHaveLength(1);
    expect(orderCalls).toHaveLength(6); // 3 rejected + 3 retried
  });

  it("signs the user out when the refresh itself fails", async () => {
    server.use(
      http.post("*/api/auth/refresh", () =>
        HttpResponse.json({ message: "Session expired" }, { status: 401 }),
      ),
    );
    setAuthToken(expiredAccessToken());
    const onUnauthorized = vi.fn();
    window.addEventListener("auth:unauthorized", onUnauthorized);

    const failure = apiClient.get("/orders");

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({
      status: 401,
      message: "Your session has expired. Please sign in again.",
    });
    expect(onUnauthorized).toHaveBeenCalled();
    window.removeEventListener("auth:unauthorized", onUnauthorized);
  });

  it("passes through a non-auth error from the retried request", async () => {
    let calls = 0;
    server.use(
      http.get("*/api/orders", () =>
        ++calls === 1
          ? HttpResponse.json({ code: "token_expired" }, { status: 401 })
          : HttpResponse.json({ message: "Database offline" }, { status: 503 }),
      ),
    );
    setAuthToken(expiredAccessToken());

    await expect(apiClient.get("/orders")).rejects.toMatchObject({
      status: 503,
      message: "Database offline",
    });
  });

  it("doesn't try to refresh for a guest", async () => {
    const refreshes = countRequests("/api/auth/refresh");

    await expect(apiClient.get("/orders")).rejects.toMatchObject({
      status: 401,
    });
    expect(refreshes).toHaveLength(0);
  });

  it("sends a valid token straight through", async () => {
    setAuthToken(issueAccessToken().accessToken);
    const refreshes = countRequests("/api/auth/refresh");

    await expect(apiClient.get("/orders")).resolves.toMatchObject({
      status: 200,
    });
    expect(refreshes).toHaveLength(0);
  });
});
