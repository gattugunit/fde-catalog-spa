import { describe, it, expect } from "vitest";
import {
  ACCESS_TOKEN_TTL_MS,
  checkBearer,
  isValidRefreshToken,
  issueAccessToken,
  issueRefreshToken,
  verifyAccessToken,
} from "@/lib/tokens";
import { requireAuth } from "@/lib/apiAuth";

const withAuth = (value?: string) =>
  new Request("http://x/api/orders", {
    headers: value ? { Authorization: value } : {},
  });

describe("mock tokens", () => {
  it("issues access tokens that expire after the TTL", () => {
    const now = 1_000_000;
    const { accessToken, expiresAt } = issueAccessToken(now);
    expect(expiresAt).toBe(now + ACCESS_TOKEN_TTL_MS);
    expect(verifyAccessToken(accessToken, now)).toBe("valid");
    expect(verifyAccessToken(accessToken, expiresAt)).toBe("expired");
  });

  it.each(["", "garbage", "fde-access.notanumber.x", "fde-refresh.123.x"])(
    "rejects malformed token %j",
    (token) => expect(verifyAccessToken(token)).toBe("invalid"),
  );

  it("recognises refresh tokens", () => {
    expect(isValidRefreshToken(issueRefreshToken())).toBe(true);
    expect(isValidRefreshToken(undefined)).toBe(false);
    expect(isValidRefreshToken("fde-access.1.x")).toBe(false);
  });

  it("checks the Bearer header", () => {
    expect(checkBearer(withAuth())).toBe("invalid");
    expect(checkBearer(withAuth("Basic abc"))).toBe("invalid");
    expect(
      checkBearer(withAuth(`Bearer ${issueAccessToken().accessToken}`)),
    ).toBe("valid");
  });
});

describe("requireAuth", () => {
  it("lets a valid token through", () => {
    expect(
      requireAuth(withAuth(`Bearer ${issueAccessToken().accessToken}`)),
    ).toBeNull();
  });

  it("tells the client an expired token can be refreshed", async () => {
    const expired = issueAccessToken(0).accessToken;
    const res = requireAuth(withAuth(`Bearer ${expired}`));
    expect(res?.status).toBe(401);
    expect(await res?.json()).toMatchObject({ code: "token_expired" });
  });

  it("rejects a missing token without suggesting a refresh", async () => {
    const res = requireAuth(withAuth());
    expect(await res?.json()).toMatchObject({ code: "unauthorized" });
  });
});
