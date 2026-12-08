// GET /api/products — Route Handler (Next's server-side API endpoint).
import { getProducts } from "@/data/catalog";

// Product data is static, so this response is generated once at build time.
export const dynamic = "force-static";

export async function GET() {
  return Response.json(await getProducts());
}
