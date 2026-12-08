// POST /api/auth/login  body: { email, password }
// The access token goes in the JSON body (the client keeps it in memory and
// sends it as a Bearer header). The refresh token goes in an httpOnly cookie.
import { cookies } from "next/headers";
import { LoginRequestSchema, type LoginResponse } from "@/api/contracts";
import { MOCK_USER, checkCredentials } from "@/data/catalog";
import { apiError, readJson, validationError } from "@/lib/apiResponse";
import {
  REFRESH_COOKIE,
  issueAccessToken,
  issueRefreshToken,
  refreshCookieOptions,
} from "@/lib/tokens";

export async function POST(request: Request) {
  const parsed = LoginRequestSchema.safeParse(await readJson(request));
  if (!parsed.success)
    return validationError("Invalid sign-in details", parsed.error);

  const { email, password } = parsed.data;
  if (!checkCredentials(email, password)) {
    // Same message for unknown email and wrong password: don't reveal which
    // accounts exist.
    return apiError(401, "invalid_credentials", "Incorrect email or password");
  }

  const cookieStore = await cookies();
  cookieStore.set(REFRESH_COOKIE, issueRefreshToken(), refreshCookieOptions);
  const body: LoginResponse = { ...issueAccessToken(), user: MOCK_USER };
  return Response.json(body);
}
