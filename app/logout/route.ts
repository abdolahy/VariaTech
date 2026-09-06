import { revokeUserSession } from "../../lib/database";
import { SESSION_COOKIE, sessionTokenFromRequest } from "../../lib/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = sessionTokenFromRequest(request);
  if (token) await revokeUserSession(token);
  const headers = new Headers({
    location: `${url.origin}/login`,
    "cache-control": "no-store",
  });
  const secure = url.protocol === "https:" ? "; Secure" : "";
  headers.append("set-cookie", `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Strict; HttpOnly${secure}`);
  return new Response(null, { status: 302, headers });
}
