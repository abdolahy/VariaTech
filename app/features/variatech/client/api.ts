export class ClientApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public requestId?: string,
  ) {
    super(message);
  }
}

export async function apiRequest<T>(url: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 20_000);
  const headers = new Headers(init.headers);

  if (init.body && !(init.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  if ((init.method ?? "GET").toUpperCase() !== "GET") {
    headers.set("x-varia-request", "1");
  }

  try {
    const response = await fetch(url, {
      ...init,
      headers,
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    });
    const body = await response.json().catch(() => ({})) as { error?: string; requestId?: string };
    if (!response.ok) {
      throw new ClientApiError(
        body.error ?? "Le service est temporairement indisponible.",
        response.status,
        body.requestId,
      );
    }
    return body as T;
  } catch (error) {
    if (error instanceof ClientApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ClientApiError("Le service met trop de temps à répondre. Réessayez dans un instant.", 408);
    }
    throw new ClientApiError("Connexion au service impossible. Vérifiez votre réseau puis réessayez.", 0);
  } finally {
    window.clearTimeout(timer);
  }
}
