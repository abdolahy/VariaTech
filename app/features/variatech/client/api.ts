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
  const timer = window.setTimeout(() => controller.abort(), 45_000);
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

export async function downloadArchive(query: { reference: string } | { scope: "consolidated" }) {
  const search = "reference" in query
    ? `reference=${encodeURIComponent(query.reference)}`
    : "scope=consolidated";
  const response = await fetch(`/api/requests/archive?${search}`, {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { error?: string; requestId?: string };
    throw new ClientApiError(body.error ?? "Le téléchargement ZIP a échoué.", response.status, body.requestId);
  }
  const blob = await response.blob();
  const matched = /filename="([^"]+)"/i.exec(response.headers.get("content-disposition") ?? "");
  const filename = matched?.[1] ?? ("reference" in query ? `${query.reference}-dossier.zip` : "varia-drive-commandes.zip");
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
}
