// Builds error responses in the contract's shape (src/api/contracts/error.ts).
// Used by the Route Handlers AND the MSW test handlers, so both always send
// exactly what the client expects.
import type { z } from "zod";
import { treeifyError } from "zod";
import type { ApiErrorBody, ApiErrorCode } from "@/api/contracts";

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string,
  issues?: unknown,
): Response {
  const body: ApiErrorBody = { message, code, ...(issues ? { issues } : {}) };
  return Response.json(body, { status });
}

export const validationError = (message: string, error: z.ZodError) =>
  apiError(400, "validation_failed", message, treeifyError(error));

/**
 * Read a JSON body without throwing: an empty or malformed body becomes
 * `undefined`, which then fails schema validation as a clean 400 instead of
 * crashing the handler with a 500.
 */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
