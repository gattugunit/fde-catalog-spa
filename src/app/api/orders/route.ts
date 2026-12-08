// GET/POST /api/orders — requires a valid access token.
import { CreateOrderRequestSchema, OrderQuerySchema } from "@/api/contracts";
import { createOrder, queryOrders } from "@/data/catalog";
import { requireAuth } from "@/lib/apiAuth";
import { readJson, validationError } from "@/lib/apiResponse";

// Orders change per request, so never cache this route.
export const dynamic = "force-dynamic";

// GET /api/orders?page=1&pageSize=5&q=logitech&sort=total&dir=asc
export async function GET(request: Request) {
  const denied = requireAuth(request);
  if (denied) return denied;

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = OrderQuerySchema.safeParse(params);
  if (!parsed.success) return validationError("Invalid query", parsed.error);
  return Response.json(queryOrders(parsed.data));
}

export async function POST(request: Request) {
  const denied = requireAuth(request);
  if (denied) return denied;

  // Never trust the client: validate the body on the server too.
  const parsed = CreateOrderRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError("Invalid order", parsed.error);
  return Response.json(createOrder(parsed.data), { status: 201 });
}
