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
    const body = await readJson<{ role?: string; name?: string; email?: string; entity?: string }>(request, 2_000);
    if (body.role !== "admin" && body.role !== "entity") throw new ApiError(400, "INVALID_ROLE", "Rôle de test invalide.");

    const response = json({ ok: true, requestId });
    response.headers.append("set-cookie", `varia_dev_role=${body.role}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);

    if (body.role === "entity" && (body.name || body.email || body.entity)) {
      const name = body.name?.trim() ?? "";
      const email = body.email?.trim().toLowerCase() ?? "";
      const entity = body.entity?.trim() ?? "";
      if (!name || name.length > 120) throw new ApiError(400, "INVALID_PROFILE", "Le nom du demandeur est invalide.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new ApiError(400, "INVALID_PROFILE", "L’adresse email est invalide.");
      if (!entity || entity.length > 140) throw new ApiError(400, "INVALID_PROFILE", "L’entité est invalide.");
      response.headers.append("set-cookie", `varia_dev_name=${encodeURIComponent(name)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);
      response.headers.append("set-cookie", `varia_dev_email=${encodeURIComponent(email)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);
      response.headers.append("set-cookie", `varia_dev_entity=${encodeURIComponent(entity)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);
    }

    return response;
  } catch (error) {
    return apiFailure(error, requestId);
  }
}
