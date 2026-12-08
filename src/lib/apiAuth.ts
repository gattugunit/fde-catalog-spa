// Shared by Route Handlers. Returns a 401 Response to send back, or null when
// the request carries a valid access token.
import { checkBearer } from "./tokens";

export function requireAuth(request: Request): Response | null {
  const result = checkBearer(request);
  if (result === "valid") return null;
  // `code` tells the client WHY: an expired token is worth refreshing, a
  // missing or malformed one is not.
  return Response.json(
    result === "expired"
      ? { message: "Access token expired", code: "token_expired" }
      : { message: "Unauthorized", code: "unauthorized" },
    { status: 401 },
  );
}
