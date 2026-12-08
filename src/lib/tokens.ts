import { getServerEnv } from "@/config/env";

// Mock token service, shared by the Route Handlers and the MSW test handlers.
//
// Real systems use a signed JWT for the access token (so the server can
// verify it without a database) and an opaque, stored, revocable refresh
// token. These mocks aren't signed; what matters for the client is the shape
// of the flow: a short-lived access token, and a long-lived refresh token the
// browser keeps in an httpOnly cookie that JavaScript can never read.

/** Access tokens expire quickly to limit the damage if one leaks. */
export const ACCESS_TOKEN_TTL_MS =
  getServerEnv().AUTH_ACCESS_TOKEN_TTL_SECONDS * 1000;

export const REFRESH_COOKIE = "fde_refresh";
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const ACCESS_PREFIX = "fde-access";
const REFRESH_PREFIX = "fde-refresh";

/** Format: fde-access.<expiry epoch ms>.<random> */
export function issueAccessToken(now = Date.now()) {
  const expiresAt = now + ACCESS_TOKEN_TTL_MS;
  return {
    accessToken: `${ACCESS_PREFIX}.${expiresAt}.${crypto.randomUUID()}`,
    expiresAt,
  };
}

export type AccessCheck = "valid" | "expired" | "invalid";

export function verifyAccessToken(
  token: string,
  now = Date.now(),
): AccessCheck {
  const [prefix, expiry, id] = token.split(".");
  const expiresAt = Number(expiry);
  if (prefix !== ACCESS_PREFIX || !id || !Number.isFinite(expiresAt)) {
    return "invalid";
  }
  return expiresAt > now ? "valid" : "expired";
}

export const issueRefreshToken = () =>
  `${REFRESH_PREFIX}.${crypto.randomUUID()}`;

export const isValidRefreshToken = (token: string | undefined) =>
  token?.startsWith(`${REFRESH_PREFIX}.`) ?? false;

/** Options for the refresh cookie (see MDN "Set-Cookie"). */
export const refreshCookieOptions = {
  httpOnly: true, // invisible to document.cookie, so XSS can't steal it
  secure: process.env.NODE_ENV === "production", // HTTPS only (localhost is exempt in browsers)
  sameSite: "strict" as const, // never sent on cross-site requests (CSRF)
  path: "/api/auth", // only sent to the auth endpoints, not every request
  maxAge: REFRESH_TOKEN_TTL_SECONDS,
};

/** Reads `Authorization: Bearer <token>` and checks it. */
export function checkBearer(request: Request): AccessCheck {
  const header = request.headers.get("Authorization");
  if (!header?.startsWith("Bearer ")) return "invalid";
  return verifyAccessToken(header.slice("Bearer ".length));
}
