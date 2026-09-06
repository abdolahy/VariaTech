import { apiFailure, json, readJson } from "../../../lib/api";
import {
  ApiError,
  assertAllowedEmailDomain,
  assertMutationRequest,
  clientAddress,
  resolveSignupEntity,
  sessionCookieHeader,
  SUPER_ADMIN_EMAIL,
} from "../../../lib/auth";
import { consumeRateLimit, createUserSession, recordAudit, registerEntityAccount } from "../../../lib/database";
import type { SessionUser } from "../../../lib/types";
import { validateSignup } from "../../../lib/validation";

export const runtime = "nodejs";
export const maxDuration = 26;

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    assertMutationRequest(request);
    const sourceIp = clientAddress(request);
    if (!await consumeRateLimit("signup", sourceIp, 10, 900)) {
      throw new ApiError(429, "RATE_LIMITED", "Trop de tentatives d’inscription. Réessayez dans 15 minutes.", { "retry-after": "900" });
    }
    const input = validateSignup(await readJson(request, 8_000));
    assertAllowedEmailDomain(input.email);
    if (input.email === SUPER_ADMIN_EMAIL) throw new ApiError(409, "ACCOUNT_EXISTS", "Ce compte est déjà administré par VARIATECH.");
    const accountInput = { ...input, entity: resolveSignupEntity(input.email, input.entity) };

    const created = await registerEntityAccount(accountInput);
    if (!created) {
      throw new ApiError(409, "ACCOUNT_EXISTS", "Un compte existe déjà pour cette adresse. Connectez-vous.");
    }

    const auditActor: SessionUser = {
      id: `account:${created.id}`,
      email: created.email,
      name: created.fullName,
      role: "entity",
      entity: created.entity,
      devMode: false,
    };
    await recordAudit(auditActor, "account.created", "entity_account", created.email, sourceIp, {
      entity: created.entity,
    });

    const session = await createUserSession(created.id);
    const response = json({
      created: true,
      user: {
        id: `account:${created.id}`,
        email: created.email,
        name: created.fullName,
        entity: created.entity,
        role: created.role,
        devMode: false,
      },
      requestId,
    }, { status: 201 });
    response.headers.append("set-cookie", sessionCookieHeader(request, session.token));
    return response;
  } catch (error) {
    return apiFailure(error, requestId);
  }
}
