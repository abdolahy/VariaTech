import { apiFailure, json, readJson } from "../../../lib/api";
import {
  ApiError,
  assertAllowedEmailDomain,
  assertMutationRequest,
  authenticate,
  clientAddress,
  SESSION_COOKIE,
  sessionTokenFromRequest,
} from "../../../lib/auth";
import {
  consumeRateLimit,
  createUserSession,
  findUserAccountByEmail,
  revokeUserSession,
} from "../../../lib/database";
import { PASSWORD_ITERATIONS, verifyPassword } from "../../../lib/passwords";
import { validateLogin } from "../../../lib/validation";

const DUMMY_SALT = "AAAAAAAAAAAAAAAAAAAAAA";
const DUMMY_HASH = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

function sessionCookie(request: Request, token: string, maxAge = 28_800) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`;
}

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
    const input = validateLogin(await readJson(request, 4_000));
    const sourceIp = clientAddress(request);
    const [ipAllowed, accountAllowed] = await Promise.all([
      consumeRateLimit("login-ip", sourceIp, 20, 900),
      consumeRateLimit("login-account", input.email, 10, 900),
    ]);
    if (!ipAllowed || !accountAllowed) {
      throw new ApiError(429, "RATE_LIMITED", "Trop de tentatives de connexion. Réessayez dans 15 minutes.", { "retry-after": "900" });
    }

    const account = await findUserAccountByEmail(input.email);
    const passwordValid = await verifyPassword(
      input.password,
      account?.passwordSalt ?? DUMMY_SALT,
      account?.passwordHash ?? DUMMY_HASH,
      account?.passwordIterations ?? PASSWORD_ITERATIONS,
    );
    if (!account || !passwordValid) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Adresse email ou mot de passe incorrect.");
    }
    assertAllowedEmailDomain(account.email);

    const previousToken = sessionTokenFromRequest(request);
    if (previousToken) await revokeUserSession(previousToken);
    const session = await createUserSession(account.id);
    const response = json({
      user: {
        id: `account:${account.id}`,
        email: account.email,
        name: account.fullName,
        entity: account.entity,
        role: account.role,
        devMode: false,
      },
      requestId,
    });
    response.headers.append("set-cookie", sessionCookie(request, session.token));
    return response;
  } catch (error) {
    return apiFailure(error, requestId);
  }
}
