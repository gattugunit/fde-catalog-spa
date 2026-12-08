// Shared by Route Handlers and MSW handlers. Returns a 401 Response to send
// back, or null when the request carries a valid access token.
import { apiError } from "./apiResponse";
import { checkBearer } from "./tokens";

export function requireAuth(request: Request): Response | null {
  const result = checkBearer(request);
  if (result === "valid") return null;
  // `code` tells the client WHY: an expired token is worth refreshing, a
  // missing or malformed one is not.
  return result === "expired"
    ? apiError(401, "token_expired", "Access token expired")
    : apiError(401, "unauthorized", "Unauthorized");
}
