// POST /api/auth/login — mock login: any email gets the demo user + token.
import { MOCK_TOKEN, MOCK_USER } from "@/data/catalog";

export async function POST() {
  return Response.json({ token: MOCK_TOKEN, user: MOCK_USER });
}
