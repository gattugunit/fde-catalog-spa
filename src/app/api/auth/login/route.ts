// POST /api/auth/login — mock login: any email gets the demo user.
// The access token goes in the JSON body (the client keeps it in memory and
// sends it as a Bearer header). The refresh token goes in an httpOnly cookie.
import { cookies } from "next/headers";
import { MOCK_USER } from "@/data/catalog";
import {
  REFRESH_COOKIE,
  issueAccessToken,
  issueRefreshToken,
  refreshCookieOptions,
} from "@/lib/tokens";

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.set(REFRESH_COOKIE, issueRefreshToken(), refreshCookieOptions);
  return Response.json({ ...issueAccessToken(), user: MOCK_USER });
}
