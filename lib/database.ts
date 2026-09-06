import { getConnectionString } from "@netlify/database";
import postgres, { type Sql } from "postgres";
import { ApiError } from "./errors";
import { hashPassword, hashSessionToken, randomSessionToken, validatePasswordStrength } from "./passwords";
import { INITIAL_SCHEMA_SQL } from "./schema";
import type { PersistedNewVfdRequest, RequestStatus, SessionUser, VfdRequest } from "./types";
import type { SignupInput } from "./validation";

let client: Sql | undefined;
let ready: Promise<void> | undefined;
let adminSeed: Promise<void> | undefined;

function databaseUrl() {
  const configured = process.env.NETLIFY_DB_URL || process.env.NETLIFY_DATABASE_URL;
  if (configured) return configured;
  try {
    return getConnectionString();
  } catch {
    throw new ApiError(
      503,
      "DATABASE_UNAVAILABLE",
      "La base de données n’est pas encore disponible. Réessayez dans un instant.",
    );
  }
}

export function database() {
  client ??= postgres(databaseUrl(), {
    max: 2,
    idle_timeout: 20,
    connect_timeout: 15,
    prepare: false,
  });
  return client;
}

const SUPER_ADMIN_EMAIL = "ayoub.louizat@ocpgroup.ma";

async function ensureSchema() {
  const sql = database();
  const [table] = await sql`
    SELECT 1 AS found
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'user_accounts'
    LIMIT 1`;
  if (table?.found) return;
  for (const statement of INITIAL_SCHEMA_SQL.split(";").map((part) => part.trim()).filter(Boolean)) {
    await sql.unsafe(statement);
  }
}

async function seedSuperAdmin() {
  const password = process.env.SUPER_ADMIN_PASSWORD?.trim().replace(/^["']|["']$/g, "");
  if (!password) return;
  adminSeed ??= (async () => {
    const sql = database();
    const [existing] = await sql`SELECT id FROM user_accounts WHERE email = ${SUPER_ADMIN_EMAIL} LIMIT 1`;
    if (existing && process.env.SUPER_ADMIN_FORCE_RESET !== "1") return;
    const credential = await hashPassword(validatePasswordStrength(password, SUPER_ADMIN_EMAIL));
    await sql`INSERT INTO user_accounts (
      full_name, email, entity, function_title, phone, role,
      password_hash, password_salt, password_iterations, status
    ) VALUES (
      'Ayoub Louizat', ${SUPER_ADMIN_EMAIL}, 'VARIATECH Solutions',
      'Super administrateur', '', 'admin', ${credential.hash},
      ${credential.salt}, ${credential.iterations}, 'active'
    )
    ON CONFLICT (email) DO UPDATE SET
      full_name = EXCLUDED.full_name,
      entity = EXCLUDED.entity,
      function_title = EXCLUDED.function_title,
      role = 'admin',
      password_hash = EXCLUDED.password_hash,
      password_salt = EXCLUDED.password_salt,
      password_iterations = EXCLUDED.password_iterations,
      status = 'active',
      updated_at = CURRENT_TIMESTAMP`;
  })().catch((error) => {
    adminSeed = undefined;
    throw error;
  });
  return adminSeed;
}

function wrapDatabaseError(error: unknown): never {
  if (error instanceof ApiError) throw error;
  const message = error instanceof Error ? error.message : String(error);
  if (/ECONNREFUSED|timeout|not been configured|password authentication|database .* does not exist|MissingDatabaseConnectionError/i.test(message)) {
    throw new ApiError(503, "DATABASE_UNAVAILABLE", "La base de données n’est pas encore disponible. Réessayez dans un instant.");
  }
  throw error;
}

export function ensureDatabase() {
  ready ??= ensureSchema()
    .then(() => {
      void seedSuperAdmin().catch((error) => {
        console.error("Super admin seed failed", error);
      });
    })
    .catch((error) => {
      ready = undefined;
      wrapDatabaseError(error);
    });
  return ready;
}

function timestamp(value: unknown) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function rowToRequest(row: Record<string, unknown>): VfdRequest {
  const payload = typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload as VfdRequest;
  return {
    ...payload,
    id: Number(row.id),
    reference: String(row.reference),
    status: String(row.status) as RequestStatus,
    fieldComments: payload.fieldComments ?? {},
    updatedAt: timestamp(row.updated_at),
  };
}

export async function listRequests(user: SessionUser): Promise<VfdRequest[]> {
  await ensureDatabase();
  const sql = database();
  const rows = user.role === "admin"
    ? await sql`SELECT * FROM vfd_requests ORDER BY created_at DESC, id DESC`
    : await sql`SELECT * FROM vfd_requests
        WHERE lower(requester_email) = ${user.email.toLowerCase()} OR entity = ${user.entity}
        ORDER BY created_at DESC, id DESC`;
  const documentRows = user.role === "admin"
    ? await sql`SELECT request_reference, filename FROM documents
        WHERE request_reference IS NOT NULL ORDER BY id ASC`
    : await sql`SELECT d.request_reference, d.filename FROM documents d
        JOIN vfd_requests r ON r.reference = d.request_reference
        WHERE d.request_reference IS NOT NULL
          AND (lower(r.requester_email) = ${user.email.toLowerCase()} OR r.entity = ${user.entity})
        ORDER BY d.id ASC`;
  const attachments = new Map<string, string[]>();
  documentRows.forEach((row) => {
    const reference = String(row.request_reference);
    attachments.set(reference, [...(attachments.get(reference) ?? []), String(row.filename)]);
  });
  return rows.map((row) => {
    const request = rowToRequest(row);
    return { ...request, attachments: attachments.get(request.reference) ?? [] };
  });
}

async function nextReference() {
  const sql = database();
  const [counter] = await sql`INSERT INTO counters (name, value) VALUES ('vfd_request', 43)
    ON CONFLICT (name) DO UPDATE SET value = counters.value + 1
    RETURNING value`;
  if (!counter) throw new Error("Request counter unavailable");
  return `VFD-${new Date().getUTCFullYear()}-${String(counter.value).padStart(4, "0")}`;
}

export async function findRequestBySubmission(submissionId: string, user: SessionUser) {
  await ensureDatabase();
  const sql = database();
  const rows = user.role === "admin"
    ? await sql`SELECT * FROM vfd_requests WHERE submission_id = ${submissionId} LIMIT 1`
    : await sql`SELECT * FROM vfd_requests
        WHERE submission_id = ${submissionId} AND lower(requester_email) = ${user.email.toLowerCase()}
        LIMIT 1`;
  return rows[0] ? rowToRequest(rows[0]) : null;
}

export async function createRequest(input: PersistedNewVfdRequest, submissionId: string): Promise<{ request: VfdRequest; created: boolean }> {
  await ensureDatabase();
  const sql = database();
  const reference = await nextReference();
  const now = new Date().toISOString();
  const full = { ...input, id: 0, reference, status: "Soumise" as const, createdAt: now, updatedAt: now };
  try {
    const [row] = await sql`INSERT INTO vfd_requests (
      reference, status, site, entity, workshop, application, need_type,
      motor_power_kw, nominal_voltage_v, quantity, criticality, desired_date,
      requester_email, submission_id, payload, created_at, updated_at
    ) VALUES (
      ${reference}, ${full.status}, ${full.site}, ${full.entity}, ${full.workshop},
      ${full.application}, ${full.needType}, ${full.motorPowerKw}, ${full.nominalVoltageV},
      ${full.quantity}, ${full.criticality}, ${full.desiredDate}, ${full.email},
      ${submissionId}, ${JSON.stringify(full)}, ${now}, ${now}
    ) RETURNING *`;
    if (!row) throw new Error("Request insert failed");
    return { request: rowToRequest(row), created: true };
  } catch (error) {
    const [existing] = await sql`SELECT * FROM vfd_requests
      WHERE submission_id = ${submissionId} AND lower(requester_email) = ${input.email.toLowerCase()}
      LIMIT 1`;
    if (existing) return { request: rowToRequest(existing), created: false };
    throw error;
  }
}

export async function claimDocuments(ids: number[], user: SessionUser) {
  await ensureDatabase();
  if (!ids.length) return [];
  const sql = database();
  const rows = await sql`SELECT id, filename FROM documents
    WHERE id IN ${sql(ids)} AND lower(uploaded_by) = ${user.email.toLowerCase()}
      AND request_reference IS NULL`;
  if (rows.length !== ids.length) throw new Error("DOCUMENT_OWNERSHIP_MISMATCH");
  const byId = new Map(rows.map((row) => [Number(row.id), String(row.filename)]));
  return ids.map((id) => ({ id, filename: byId.get(id) as string }));
}

export async function attachDocuments(ids: number[], reference: string, user: SessionUser) {
  if (!ids.length) return;
  const sql = database();
  const result = await sql`UPDATE documents SET request_reference = ${reference}
    WHERE id IN ${sql(ids)} AND lower(uploaded_by) = ${user.email.toLowerCase()}
      AND request_reference IS NULL`;
  if (result.count !== ids.length) throw new Error("Document claim failed");
}

export async function removeFailedRequest(reference: string) {
  await database()`DELETE FROM vfd_requests WHERE reference = ${reference}`;
}

export async function updateRequest(id: number, updates: Partial<Pick<VfdRequest, "status">>) {
  await ensureDatabase();
  const sql = database();
  const [current] = await sql`SELECT * FROM vfd_requests WHERE id = ${id} LIMIT 1`;
  if (!current) return null;
  const request = { ...rowToRequest(current), ...updates, updatedAt: new Date().toISOString() } as VfdRequest;
  const [row] = await sql`UPDATE vfd_requests
    SET status = ${request.status},
        payload = ${JSON.stringify(request)},
        updated_at = ${request.updatedAt}
    WHERE id = ${id}
    RETURNING *`;
  return row ? rowToRequest(row) : null;
}

export type StoredUserAccount = {
  id: number;
  fullName: string;
  email: string;
  entity: string;
  role: "entity" | "admin";
  passwordHash: string;
  passwordSalt: string;
  passwordIterations: number;
};

function rowToUserAccount(row: Record<string, unknown>): StoredUserAccount {
  return {
    id: Number(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    entity: String(row.entity),
    role: row.role === "admin" ? "admin" : "entity",
    passwordHash: String(row.password_hash),
    passwordSalt: String(row.password_salt),
    passwordIterations: Number(row.password_iterations),
  };
}

export async function findUserAccountByEmail(email: string) {
  await ensureDatabase();
  if (email.trim().toLowerCase() === SUPER_ADMIN_EMAIL) await seedSuperAdmin();
  const [row] = await database()`SELECT id, full_name, email, entity, role,
      password_hash, password_salt, password_iterations
    FROM user_accounts
    WHERE lower(email) = ${email.toLowerCase()} AND status = 'active'
    LIMIT 1`;
  return row ? rowToUserAccount(row) : null;
}

export async function registerEntityAccount(input: SignupInput) {
  await ensureDatabase();
  const credential = await hashPassword(input.password);
  const [row] = await database()`INSERT INTO user_accounts (
      full_name, email, entity, function_title, phone, role,
      password_hash, password_salt, password_iterations, status
    ) VALUES (
      ${input.fullName}, ${input.email}, ${input.entity}, ${input.functionTitle},
      ${input.phone}, 'entity', ${credential.hash}, ${credential.salt},
      ${credential.iterations}, 'active'
    )
    ON CONFLICT (email) DO NOTHING
    RETURNING id, full_name, email, entity, role,
      password_hash, password_salt, password_iterations`;
  return row ? rowToUserAccount(row) : null;
}

export async function createUserSession(accountId: number) {
  await ensureDatabase();
  const sql = database();
  const token = randomSessionToken();
  const tokenHash = await hashSessionToken(token);
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1_000).toISOString();
  await sql.begin(async (transaction) => {
    await transaction`DELETE FROM user_sessions WHERE expires_at <= CURRENT_TIMESTAMP`;
    await transaction`INSERT INTO user_sessions (token_hash, account_id, expires_at)
      VALUES (${tokenHash}, ${accountId}, ${expiresAt})`;
  });
  return { token, expiresAt };
}

export async function resolveUserSession(token: string): Promise<SessionUser | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  await ensureDatabase();
  const tokenHash = await hashSessionToken(token);
  const [row] = await database()`SELECT a.id, a.full_name, a.email, a.entity, a.role
    FROM user_sessions s
    JOIN user_accounts a ON a.id = s.account_id
    WHERE s.token_hash = ${tokenHash}
      AND s.expires_at > CURRENT_TIMESTAMP
      AND a.status = 'active'
    LIMIT 1`;
  if (!row) return null;
  return {
    id: `account:${Number(row.id)}`,
    name: String(row.full_name),
    email: String(row.email),
    entity: String(row.entity),
    role: row.role === "admin" ? "admin" : "entity",
    devMode: false,
  };
}

export async function revokeUserSession(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return;
  await ensureDatabase();
  await database()`DELETE FROM user_sessions WHERE token_hash = ${await hashSessionToken(token)}`;
}

export async function consumeRateLimit(scope: string, identifier: string, limit: number, windowSeconds: number) {
  await ensureDatabase();
  const fingerprint = new Uint8Array(await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${scope}:${identifier}`),
  ));
  const keyHash = [...fingerprint].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const [row] = await database()`INSERT INTO security_rate_limits (key_hash, window_start, attempts)
    VALUES (${keyHash}, CURRENT_TIMESTAMP, 1)
    ON CONFLICT (key_hash) DO UPDATE SET
      attempts = CASE
        WHEN security_rate_limits.window_start <= CURRENT_TIMESTAMP - (${windowSeconds} * INTERVAL '1 second')
        THEN 1 ELSE security_rate_limits.attempts + 1
      END,
      window_start = CASE
        WHEN security_rate_limits.window_start <= CURRENT_TIMESTAMP - (${windowSeconds} * INTERVAL '1 second')
        THEN CURRENT_TIMESTAMP ELSE security_rate_limits.window_start
      END
    RETURNING attempts`;
  return Number(row?.attempts ?? limit + 1) <= limit;
}

export async function recordAudit(
  user: SessionUser,
  action: string,
  targetType: string,
  targetId: string,
  sourceIp: string,
  details: Record<string, unknown> = {},
) {
  try {
    await ensureDatabase();
    await database()`INSERT INTO audit_logs (
      actor_id, actor_email, action, target_type, target_id, source_ip, details
    ) VALUES (
      ${user.id}, ${user.email}, ${action}, ${targetType}, ${targetId},
      ${sourceIp}, ${JSON.stringify(details)}
    )`;
  } catch (error) {
    console.error("Audit log write failed", { action, targetType, targetId, error });
  }
}
