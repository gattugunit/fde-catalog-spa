// Shared by Route Handlers: the mock API only checks that a Bearer token exists.
export function isAuthorized(request: Request): boolean {
  return request.headers.get("Authorization")?.startsWith("Bearer ") ?? false;
}

export const unauthorized = () =>
  Response.json({ message: "Unauthorized" }, { status: 401 });
