import { ApiError } from "./auth";

export function json(data: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("cache-control", "no-store, max-age=0");
  headers.set("content-type", "application/json; charset=utf-8");
  return Response.json(data, { ...init, headers });
}

export function apiFailure(error: unknown, requestId = crypto.randomUUID()) {
  if (error instanceof ApiError) {
    return json({ error: error.message, code: error.code, requestId }, { status: error.status });
  }
  console.error(`[${requestId}] Unhandled API error`, error);
  return json(
    { error: "Une erreur interne est survenue. Réessayez ou communiquez cet identifiant au support.", code: "INTERNAL_ERROR", requestId },
    { status: 500 },
  );
}

export async function readJson<T>(request: Request, maxBytes = 64_000): Promise<T> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "Le contenu doit être envoyé au format JSON.");
  }
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) throw new ApiError(413, "PAYLOAD_TOO_LARGE", "La requête est trop volumineuse.");
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "La requête est trop volumineuse.");
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Le contenu JSON est invalide.");
  }
}
