import { apiFailure, json, readJson } from "../../../lib/api";
import { ApiError, assertMutationRequest, authenticate, isDevelopmentBypassEnabled } from "../../../lib/auth";

export async function GET(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    return json({ user: await authenticate(request), requestId });
  } catch (error) {
    return apiFailure(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    assertMutationRequest(request);
    if (!isDevelopmentBypassEnabled()) throw new ApiError(404, "NOT_FOUND", "Ressource introuvable.");
    const body = await readJson<{ role?: string }>(request, 1_000);
    if (body.role !== "admin" && body.role !== "entity") throw new ApiError(400, "INVALID_ROLE", "Rôle de test invalide.");
    const response = json({ ok: true, requestId });
    response.headers.append("set-cookie", `varia_dev_role=${body.role}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);
    return response;
  } catch (error) {
    return apiFailure(error, requestId);
  }
}
