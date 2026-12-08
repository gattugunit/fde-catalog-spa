// GET /api/products/:id
import { getProductById } from "@/data/catalog";
import { apiError } from "@/lib/apiResponse";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) return apiError(404, "not_found", "Product not found");
  return Response.json(product);
}
