import { env } from "cloudflare:workers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { resolveUserSession } from "./database";
import { ApiError } from "./errors";
import type { SessionUser, UserRole } from "./types";

export { ApiError } from "./errors";

type RuntimeEnv = {
  DB: D1Database;
  ENVIRONMENT?: string;
  DEV_AUTH_BYPASS?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  ENTITY_EMAIL_MAP?: string;
  ENTITY_DOMAIN_MAP?: string;
};

export const ENTITY_EMAIL_DOMAIN = "ocpgroup.ma";
export const SUPER_ADMIN_EMAIL = "ayoub.louizat@ocpgroup.ma";
export const SESSION_COOKIE = "varia_session";

const jwks = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function runtimeEnv() {
  return env as unknown as RuntimeEnv;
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
    throw new ApiError(403, "EMAIL_DOMAIN_NOT_ALLOWED", `Seules les adresses @${ENTITY_EMAIL_DOMAIN} sont autorisées.`);
  }
}

export function resolveSignupEntity(email: string, requestedEntity: string) {
  const config = runtimeEnv();
  const normalizedEmail = email.trim().toLowerCase();
  const exactEntity = parseEntityMap(config.ENTITY_EMAIL_MAP)[normalizedEmail];
  if (exactEntity) return exactEntity;
  const domain = normalizedEmail.split("@")[1] ?? "";
  const domainEntity = parseEntityMap(config.ENTITY_DOMAIN_MAP)[domain];
  if (domainEntity) return domainEntity;
  if (isDevelopmentBypassEnabled()) return requestedEntity.trim();
  throw new ApiError(403, "ENTITY_NOT_ASSIGNED", "Votre identité n’est rattachée à aucune entité autorisée.");
}

export async function verifyEnterpriseIdentity(request: Request) {
  const config = runtimeEnv();
  const team = config.CF_ACCESS_TEAM_DOMAIN?.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const audience = config.CF_ACCESS_AUD?.trim();
  if (!team || !audience || !/^[a-z0-9.-]+\.cloudflareaccess\.com$/.test(team)) {
    throw new ApiError(503, "IDENTITY_NOT_CONFIGURED", "Le service d’identité de l’entreprise n’est pas configuré.");
  }

  const assertion = request.headers.get("cf-access-jwt-assertion");
  if (!assertion) throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Authentification d’entreprise requise.");

  const certUrl = `https://${team}/cdn-cgi/access/certs`;
  let keySet = jwks.get(certUrl);
  if (!keySet) {
    keySet = createRemoteJWKSet(new URL(certUrl));
    jwks.set(certUrl, keySet);
  }

  try {
    const { payload } = await jwtVerify(assertion, keySet, {
      issuer: `https://${team}`,
      audience,
      algorithms: ["RS256"],
    });
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    if (!email || !email.includes("@")) throw new Error("email claim missing");
    assertAllowedEmailDomain(email);
    const role: UserRole = email === SUPER_ADMIN_EMAIL ? "admin" : "entity";
    return {
      id: typeof payload.sub === "string" ? payload.sub : email,
      email,
      name: typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : email.split("@")[0],
      role,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(401, "INVALID_IDENTITY", "La session d’entreprise est invalide ou expirée.");
  }
}

export async function authenticate(request: Request): Promise<SessionUser> {
  const token = sessionTokenFromRequest(request);
  if (!token) throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Connexion requise.");
  const user = await resolveUserSession(runtimeEnv().DB, token);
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
  if (origin && origin !== new URL(request.url).origin) {
    throw new ApiError(403, "ORIGIN_MISMATCH", "Origine de la requête invalide.");
  }
}

export function isDevelopmentBypassEnabled() {
  const config = runtimeEnv();
  return config.ENVIRONMENT === "development" && config.DEV_AUTH_BYPASS === "true";
}

export function clientAddress(request: Request) {
  return request.headers.get("cf-connecting-ip") ?? "unknown";
}
