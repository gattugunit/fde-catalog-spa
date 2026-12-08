// PATCH /api/orders/:id  body: { "status": "cancelled" }
import { OrderPatchSchema } from "@/api/contracts";
import { cancelOrder } from "@/data/catalog";
import { requireAuth } from "@/lib/apiAuth";
import { apiError, readJson, validationError } from "@/lib/apiResponse";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = requireAuth(request);
  if (denied) return denied;

  const parsed = OrderPatchSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError("Invalid update", parsed.error);

  const { id } = await params;
  const result = cancelOrder(id);
  if (!result.ok) {
    // 404: no such order. 409 Conflict: it exists but has already shipped.
    return apiError(
      result.status,
      result.status === 404 ? "not_found" : "conflict",
      result.message,
    );
  }
  return Response.json(result.order);
}
