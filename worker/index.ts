import handler from "vinext/server/app-router-entry";

function applySecurityHeaders(response: Response, request: Request) {
  const secured = new Response(response.body, response);
  const url = new URL(request.url);
  secured.headers.set("x-content-type-options", "nosniff");
  secured.headers.set("x-dns-prefetch-control", "off");
  secured.headers.set("x-frame-options", "DENY");
  secured.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  secured.headers.set("cross-origin-opener-policy", "same-origin");
  secured.headers.set("cross-origin-resource-policy", "same-origin");
  secured.headers.set("origin-agent-cluster", "?1");
  secured.headers.set("x-permitted-cross-domain-policies", "none");
  secured.headers.set("permissions-policy", "accelerometer=(), camera=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=()");
  const upgrade = url.protocol === "https:" ? "; upgrade-insecure-requests" : "";
  secured.headers.set(
    "content-security-policy",
    `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'${upgrade}`,
  );
  if (url.protocol === "https:") secured.headers.set("strict-transport-security", "max-age=63072000; includeSubDomains; preload");
  if (url.pathname.startsWith("/api/") || (request.headers.get("accept") ?? "").includes("text/html")) {
    secured.headers.set("cache-control", "no-store, max-age=0");
    secured.headers.set("pragma", "no-cache");
  } else if (url.pathname.startsWith("/_next/static/")) {
    secured.headers.set("cache-control", "public, max-age=31536000, immutable");
  }
  if (url.pathname.startsWith("/portal") || url.pathname.startsWith("/admin") || url.pathname.startsWith("/api/")) {
    secured.headers.set("x-robots-tag", "noindex, nofollow, noarchive");
  }
  secured.headers.delete("x-powered-by");
  return secured;
}

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext): Promise<Response> {
    const response = await handler.fetch(request, env, ctx);
    return applySecurityHeaders(response, request);
  },
};

export default worker;
