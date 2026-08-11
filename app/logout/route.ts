export async function GET(request: Request) {
  const url = new URL(request.url);
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  const headers = new Headers({
    location: local ? "/login" : `${url.origin}/cdn-cgi/access/logout`,
    "cache-control": "no-store",
  });
  if (local) headers.append("set-cookie", "varia_dev_role=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly");
  return new Response(null, { status: 302, headers });
}
