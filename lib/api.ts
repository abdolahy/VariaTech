import { ApiError } from "./errors";

export function json(data: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("cache-control", "no-store, max-age=0");
  headers.set("content-type", "application/json; charset=utf-8");
  return Response.json(data, { ...init, headers });
}

export function apiFailure(error: unknown, requestId = crypto.randomUUID()) {
  if (error instanceof ApiError) {
    return json({ error: error.message, code: error.code, requestId }, { status: error.status, headers: error.headers });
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
  const declaredHeader = request.headers.get("content-length");
  if (declaredHeader !== null) {
    const normalized = declaredHeader.trim();
    if (!/^\d+$/.test(normalized)) throw new ApiError(400, "INVALID_CONTENT_LENGTH", "La taille déclarée de la requête est invalide.");
    if (Number(normalized) > maxBytes) throw new ApiError(413, "PAYLOAD_TOO_LARGE", "La requête est trop volumineuse.");
  }

  const chunks: Uint8Array[] = [];
  let received = 0;
  const reader = request.body?.getReader();
  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new ApiError(413, "PAYLOAD_TOO_LARGE", "La requête est trop volumineuse.");
      }
      chunks.push(value);
    }
  }

  const bytes = new Uint8Array(received);
  let offset = 0;
  chunks.forEach((chunk) => {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  });
  const text = new TextDecoder().decode(bytes);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Le contenu JSON est invalide.");
  }
}
