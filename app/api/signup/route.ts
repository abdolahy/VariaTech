import { env } from "cloudflare:workers";
import { apiFailure, json, readJson } from "../../../lib/api";
import { ApiError, assertAllowedEmailDomain, assertMutationRequest, clientAddress, isDevelopmentBypassEnabled, resolveSignupEntity, SUPER_ADMIN_EMAIL, verifyEnterpriseIdentity } from "../../../lib/auth";
import { consumeRateLimit, recordAudit, registerEntityAccount } from "../../../lib/database";
import type { SessionUser } from "../../../lib/types";
import { validateSignup } from "../../../lib/validation";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    assertMutationRequest(request);
    const sourceIp = clientAddress(request);
    const developmentBypass = isDevelopmentBypassEnabled();
    if (!developmentBypass && !await consumeRateLimit(env.DB, "signup", sourceIp, 10, 900)) {
      throw new ApiError(429, "RATE_LIMITED", "Trop de tentatives d’inscription. Réessayez dans 15 minutes.", { "retry-after": "900" });
    }
    const input = validateSignup(await readJson(request, 8_000));
    assertAllowedEmailDomain(input.email);
    if (input.email === SUPER_ADMIN_EMAIL) throw new ApiError(409, "ACCOUNT_EXISTS", "Ce compte est déjà administré par VARIATECH.");
    if (!developmentBypass) {
      const identity = await verifyEnterpriseIdentity(request);
      if (identity.email !== input.email) {
        throw new ApiError(403, "IDENTITY_MISMATCH", "L’adresse inscrite doit correspondre à votre identité d’entreprise.");
      }
    }
    const account = { ...input, entity: resolveSignupEntity(input.email, input.entity) };

    const created = await registerEntityAccount(env.DB, account);
    if (!created) {
      throw new ApiError(409, "ACCOUNT_EXISTS", "Un compte existe déjà pour cette adresse. Connectez-vous.");
    }

    const auditActor: SessionUser = {
      id: `account:${input.email}`,
      email: input.email,
      name: input.fullName,
      role: "entity",
      entity: account.entity,
      devMode: false,
    };
    await recordAudit(env.DB, auditActor, "account.created", "entity_account", input.email, sourceIp, {
      entity: account.entity,
    });

    return json({ created: true, requestId }, { status: 201 });
  } catch (error) {
    return apiFailure(error, requestId);
  }
}
