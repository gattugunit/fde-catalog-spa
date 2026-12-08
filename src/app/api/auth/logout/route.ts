// POST /api/auth/logout — JavaScript can't delete an httpOnly cookie, so the
// server has to.
import { cookies } from "next/headers";
import { REFRESH_COOKIE, refreshCookieOptions } from "@/lib/tokens";

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete({ name: REFRESH_COOKIE, path: refreshCookieOptions.path });
  return new Response(null, { status: 204 });
}
