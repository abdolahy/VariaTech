import { resolveUserSession } from "./database";
import { ApiError } from "./errors";
import type { SessionUser, UserRole } from "./types";

export { ApiError } from "./errors";

export const ENTITY_EMAIL_DOMAIN = "ocpgroup.ma";
export const SUPER_ADMIN_EMAIL = "ayoub.louizat@ocpgroup.ma";
export const SESSION_COOKIE = "varia_session";
export const SESSION_MAX_AGE_SECONDS = 28_800;

function firstHeader(request: Request, name: string) {
  return request.headers.get(name)?.split(",")[0]?.trim() || "";
}

export function publicOrigin(request: Request) {
  const host = firstHeader(request, "x-forwarded-host") || firstHeader(request, "host") || new URL(request.url).host;
  const proto = firstHeader(request, "x-forwarded-proto") || new URL(request.url).protocol.replace(":", "") || "https";
  return `${proto}://${host}`;
}

function cookieSecureFlag(request: Request) {
  return publicOrigin(request).startsWith("https:") ? "; Secure" : "";
}

export function sessionCookieHeader(request: Request, token: string, maxAge = SESSION_MAX_AGE_SECONDS) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${cookieSecureFlag(request)}`;
}

export function expiredSessionCookieHeader(request: Request) {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly${cookieSecureFlag(request)}`;
}

function parseEntityMap(value?: string) {
  if (!value) return {} as Record<string, string>;
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed)
      .filter((entry): entry is [string, string] => typeof entry[1] === "string" && Boolean(entry[1].trim()))
      .map(([key, entity]) => [key.trim().toLowerCase(), entity.trim()]));
  } catch {
    return {} as Record<string, string>;
  }
}

export function sessionTokenFromRequest(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  for (const part of cookie.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key !== SESSION_COOKIE) continue;
    try {
      return decodeURIComponent(value.join("="));
    } catch {
      return null;
    }
  }
  return null;
}

export function assertAllowedEmailDomain(email: string) {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  if (domain !== ENTITY_EMAIL_DOMAIN) {
    throw new ApiError(403, "EMAIL_DOMAIN_NOT_ALLOWED", `Utilisez une adresse professionnelle @${ENTITY_EMAIL_DOMAIN}. Les adresses Gmail ou personnelles ne sont pas acceptées.`);
  }
}

export function resolveSignupEntity(email: string, requestedEntity: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const exactEntity = parseEntityMap(process.env.ENTITY_EMAIL_MAP)[normalizedEmail];
  if (exactEntity) return exactEntity;
  const domain = normalizedEmail.split("@")[1] ?? "";
  return parseEntityMap(process.env.ENTITY_DOMAIN_MAP)[domain] ?? requestedEntity.trim();
}

export async function authenticate(request: Request): Promise<SessionUser> {
  const token = sessionTokenFromRequest(request);
  if (!token) throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Connexion requise.");
  const user = await resolveUserSession(token);
  if (!user) throw new ApiError(401, "INVALID_SESSION", "La session est invalide ou expirée.");
  return user;
}

export function requireRole(user: SessionUser, role: UserRole) {
  if (user.role !== role) throw new ApiError(403, "ACCESS_DENIED", "Cette action n’est pas autorisée pour votre rôle.");
}

export function assertMutationRequest(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site") throw new ApiError(403, "CROSS_SITE_REQUEST", "Requête intersite refusée.");
  if (request.headers.get("x-varia-request") !== "1") {
    throw new ApiError(403, "REQUEST_VERIFICATION_FAILED", "En-tête de vérification manquant.");
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== publicOrigin(request) && origin !== new URL(request.url).origin) {
    throw new ApiError(403, "ORIGIN_MISMATCH", "Origine de la requête invalide.");
  }
}

export function clientAddress(request: Request) {
  return request.headers.get("x-nf-client-connection-ip")
    ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "unknown";
}
