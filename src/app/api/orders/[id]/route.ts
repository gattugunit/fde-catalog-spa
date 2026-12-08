// PATCH /api/orders/:id  body: { "status": "cancelled" }
import { z } from "zod";
import { OrderPatchSchema } from "@/features/catalog/schemas";
import { cancelOrder } from "@/data/catalog";
import { isAuthorized, unauthorized } from "@/lib/apiAuth";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isAuthorized(request)) return unauthorized();

  const parsed = OrderPatchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json(
      { message: "Invalid update", issues: z.treeifyError(parsed.error) },
      { status: 400 },
    );
  }

  const { id } = await params;
  const result = cancelOrder(id);
  if (!result.ok) {
    // 404: no such order. 409 Conflict: it exists but has already shipped.
    return Response.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return Response.json(result.order);
}
