import { MOCK_USER } from "@/data/catalog";
import { issueAccessToken } from "@/lib/tokens";

export const SESSION_KEY = "fde_auth_session";

/** An access token whose expiry is in the past. */
export const expiredAccessToken = () =>
  issueAccessToken(Date.now() - 24 * 60 * 60 * 1000).accessToken;

/** Signs the test user in, as if they had logged in earlier. */
export function saveTestSession({ expired = false } = {}) {
  const accessToken = expired
    ? expiredAccessToken()
    : issueAccessToken().accessToken;
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ accessToken, user: MOCK_USER }),
  );
  return accessToken;
}

export const readSavedSession = () =>
  JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as {
    accessToken: string;
  } | null;
