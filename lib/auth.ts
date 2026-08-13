import { env } from "cloudflare:workers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { SessionUser, UserRole } from "./types";

type RuntimeEnv = {
  ENVIRONMENT?: string;
  DEV_AUTH_BYPASS?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  VARIATECH_ADMIN_EMAILS?: string;
  ALLOWED_EMAIL_DOMAINS?: string;
  ENTITY_EMAIL_MAP?: string;
};

const jwks = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

function runtimeEnv() {
  return env as unknown as RuntimeEnv;
}

function readCookie(request: Request, name: string) {
  const cookie = request.headers.get("cookie") ?? "";
  for (const part of cookie.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return null;
}

function parseList(value?: string) {
  return new Set((value ?? "").split(",").map((item) => item.trim().toLowerCase()).filter(Boolean));
}

function parseEntityMap(value?: string) {
  if (!value) return {} as Record<string, string>;
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed)
      .filter((entry): entry is [string, string] => typeof entry[1] === "string" && Boolean(entry[1].trim()))
      .map(([email, entity]) => [email.trim().toLowerCase(), entity.trim()]));
  } catch {
    return {} as Record<string, string>;
  }
}

function resolveEntity(email: string, config: RuntimeEnv) {
  const mapping = parseEntityMap(config.ENTITY_EMAIL_MAP);
  const entity = mapping[email];
  if (!entity) throw new ApiError(403, "ENTITY_NOT_ASSIGNED", "Votre compte n’est rattaché à aucune entité. Contactez l’administrateur VARIATECH.");
  return entity;
}

function devUser(request: Request, config: RuntimeEnv): SessionUser | null {
  if (config.ENVIRONMENT !== "development" || config.DEV_AUTH_BYPASS !== "true") return null;
  const role: UserRole = readCookie(request, "varia_dev_role") === "entity" ? "entity" : "admin";
  if (role === "admin") {
    return { id: "dev-admin", email: "nadia.berrada@variatech.ma", name: "Nadia Berrada", role, entity: "VARIATECH Solutions", devMode: true };
  }

  const email = readCookie(request, "varia_dev_email")?.trim().toLowerCase() || "y.elamrani@ocp.ma";
  const name = readCookie(request, "varia_dev_name")?.trim() || "Youssef El Amrani";
  const entity = readCookie(request, "varia_dev_entity")?.trim() || "OCP — Laverie";
  return { id: `dev-entity:${email}`, email, name, role, entity, devMode: true };
}

export async function authenticate(request: Request): Promise<SessionUser> {
  const config = runtimeEnv();
  const local = devUser(request, config);
  if (local) return local;

  const team = config.CF_ACCESS_TEAM_DOMAIN?.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const audience = config.CF_ACCESS_AUD?.trim();
  if (!team || !audience || !/^[a-z0-9.-]+\.cloudflareaccess\.com$/.test(team)) {
    throw new ApiError(503, "IDENTITY_NOT_CONFIGURED", "Le service d’identité de l’entreprise n’est pas configuré.");
  }

  const assertion = request.headers.get("cf-access-jwt-assertion");
  if (!assertion) throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Authentification requise.");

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

    const admins = parseList(config.VARIATECH_ADMIN_EMAILS);
    const allowedDomains = parseList(config.ALLOWED_EMAIL_DOMAINS);
    const domain = email.split("@")[1];
    const role: UserRole = admins.has(email) ? "admin" : "entity";
    if (role !== "admin" && !allowedDomains.has(domain)) {
      throw new ApiError(403, "ACCESS_DENIED", "Votre compte n’est pas autorisé sur cette plateforme.");
    }

    const name = typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : email.split("@")[0];
    return {
      id: typeof payload.sub === "string" ? payload.sub : email,
      email,
      name,
      role,
      entity: role === "admin" ? "VARIATECH Solutions" : resolveEntity(email, config),
      devMode: false,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(401, "INVALID_IDENTITY", "La session d’entreprise est invalide ou expirée.");
  }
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
