// Every non-2xx response uses this body, so the client can handle errors in
// one place (see toApiError in src/api/client.ts).
import { z } from "zod";

export const ApiErrorCodeSchema = z.enum([
  "unauthorized", // 401: missing or invalid credentials / token
  "token_expired", // 401: access token expired; refresh and retry
  "refresh_failed", // 401: refresh token missing or invalid; sign in again
  "invalid_credentials", // 401: wrong email or password
  "validation_failed", // 400: body or query failed validation (see issues)
  "not_found", // 404
  "conflict", // 409: valid request the current state doesn't allow
  "internal_error", // 5xx
]);
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

export const ApiErrorBodySchema = z.object({
  message: z.string(),
  code: ApiErrorCodeSchema,
  /** Field-level details for validation_failed (z.treeifyError output). */
  issues: z.unknown().optional(),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;
