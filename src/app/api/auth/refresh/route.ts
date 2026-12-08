// POST /api/auth/refresh — trade the refresh cookie for a new access token.
// The refresh token is rotated (replaced) on every use, so a stolen copy
// stops working as soon as the real user refreshes.
import { cookies } from "next/headers";
import { apiError } from "@/lib/apiResponse";
import {
  REFRESH_COOKIE,
  issueAccessToken,
  issueRefreshToken,
  isValidRefreshToken,
  refreshCookieOptions,
} from "@/lib/tokens";

export const dynamic = "force-dynamic";

export async function POST() {
  const cookieStore = await cookies();
  if (!isValidRefreshToken(cookieStore.get(REFRESH_COOKIE)?.value)) {
    cookieStore.delete({
      name: REFRESH_COOKIE,
      path: refreshCookieOptions.path,
    });
    return apiError(401, "refresh_failed", "Session expired");
  }
  cookieStore.set(REFRESH_COOKIE, issueRefreshToken(), refreshCookieOptions);
  return Response.json(issueAccessToken());
}
