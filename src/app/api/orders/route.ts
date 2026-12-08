// GET/POST /api/orders — requires a Bearer token, like a real protected API.
import { z } from "zod";
import { OrderQuerySchema, OrderSchema } from "@/features/catalog/schemas";
import { createOrder, queryOrders } from "@/data/catalog";
import { requireAuth } from "@/lib/apiAuth";

// Orders change per request, so never cache this route.
export const dynamic = "force-dynamic";

const CreateOrderBody = OrderSchema.pick({ items: true, total: true });

// GET /api/orders?page=1&pageSize=5&q=logitech&sort=total&dir=asc
export async function GET(request: Request) {
  const denied = requireAuth(request);
  if (denied) return denied;

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = OrderQuerySchema.safeParse(params);
  if (!parsed.success) {
    return Response.json(
      { message: "Invalid query", issues: z.treeifyError(parsed.error) },
      { status: 400 },
    );
  }
  return Response.json(queryOrders(parsed.data));
}

export async function POST(request: Request) {
  const denied = requireAuth(request);
  if (denied) return denied;

  // Never trust the client: validate the body on the server too.
  const parsed = CreateOrderBody.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json(
      { message: "Invalid order", issues: z.treeifyError(parsed.error) },
      { status: 400 },
    );
  }
  return Response.json(createOrder(parsed.data), { status: 201 });
}
