import { revokeUserSession } from "../../lib/database";
import { expiredSessionCookieHeader, publicOrigin, sessionTokenFromRequest } from "../../lib/auth";

export async function GET(request: Request) {
  const token = sessionTokenFromRequest(request);
  if (token) await revokeUserSession(token);
  const headers = new Headers({
    location: `${publicOrigin(request)}/login`,
    "cache-control": "no-store",
  });
  headers.append("set-cookie", expiredSessionCookieHeader(request));
  return new Response(null, { status: 302, headers });
}
