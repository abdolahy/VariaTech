import { env } from "cloudflare:workers";
import { demoCatalogue, demoRequests } from "./demo-data";
import { hashPassword, hashSessionToken, randomSessionToken, validatePasswordStrength } from "./passwords";
import type { CatalogueItem, PersistedNewVfdRequest, RequestStatus, SessionUser, VfdRequest } from "./types";
import type { SignupInput } from "./validation";

const ready = new WeakMap<D1Database, Promise<void>>();

function shouldSeedDemoData() {
  const config = env as unknown as { ENVIRONMENT?: string; DEV_SEED_DATA?: string };
  return config.ENVIRONMENT === "development" && config.DEV_SEED_DATA === "true";
}

function runtimeConfig() {
  return env as unknown as {
    ENVIRONMENT?: string;
    SUPER_ADMIN_PASSWORD?: string;
  };
}

const SUPER_ADMIN_EMAIL = "ayoub.louizat@ocpgroup.ma";

async function seedSuperAdmin(db: D1Database) {
  const config = runtimeConfig();
  const password = config.SUPER_ADMIN_PASSWORD;
  if (!password) {
    if (config.ENVIRONMENT === "production") throw new Error("SUPER_ADMIN_PASSWORD is required in production");
    return;
  }
  const credential = await hashPassword(validatePasswordStrength(password, SUPER_ADMIN_EMAIL));
  await db.prepare(`INSERT INTO user_accounts (
    full_name, email, entity, function_title, phone, role,
    password_hash, password_salt, password_iterations, status
  ) VALUES (?, ?, ?, ?, '', 'admin', ?, ?, ?, 'active')
  ON CONFLICT(email) DO UPDATE SET
    full_name = excluded.full_name,
    entity = excluded.entity,
    function_title = excluded.function_title,
    role = 'admin',
    password_hash = excluded.password_hash,
    password_salt = excluded.password_salt,
    password_iterations = excluded.password_iterations,
    status = 'active',
    updated_at = CURRENT_TIMESTAMP`)
    .bind(
      "Ayoub Louizat",
      SUPER_ADMIN_EMAIL,
      "VARIATECH Solutions",
      "Super administrateur",
      credential.hash,
      credential.salt,
      credential.iterations,
    )
    .run();
}

export function ensureDatabase(db: D1Database) {
  const existing = ready.get(db);
  if (existing) return existing;
  const initialization = initialize(db).catch((error) => {
    ready.delete(db);
    throw error;
  });
  ready.set(db, initialization);
  return initialization;
}

async function initialize(db: D1Database) {
  await seedSuperAdmin(db);

  const requestCount = await db.prepare("SELECT COUNT(*) AS count FROM vfd_requests").first<{ count: number }>();
  if (shouldSeedDemoData() && !requestCount?.count) {
    await db.batch(demoRequests.map((item) => db.prepare(`INSERT INTO vfd_requests (
      reference, status, site, entity, workshop, application, need_type,
      motor_power_kw, nominal_voltage_v, quantity, criticality, desired_date,
      requester_email, assigned_product, payload, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        item.reference, item.status, item.site, item.entity, item.workshop,
        item.application, item.needType, item.motorPowerKw, item.nominalVoltageV,
        item.quantity, item.criticality, item.desiredDate, item.email,
        item.assignedProduct ?? null, JSON.stringify(item), item.createdAt, item.updatedAt,
      )));
  }

  const catalogueCount = await db.prepare("SELECT COUNT(*) AS count FROM catalogue_items").first<{ count: number }>();
  if (shouldSeedDemoData() && !catalogueCount?.count) {
    await db.batch(demoCatalogue.map((item) => db.prepare(`INSERT INTO catalogue_items (
      reference, name, power_kw, voltage_v, current_a, status, payload
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(item.reference, item.name, item.powerKw, item.voltageV, item.currentA, item.status, JSON.stringify(item))));
  }

  await db.prepare("INSERT INTO counters (name, value) VALUES ('vfd_request', 42) ON CONFLICT(name) DO NOTHING").run();
  await db.prepare("PRAGMA optimize").run();
}

function rowToRequest(row: Record<string, unknown>): VfdRequest {
  const payload = JSON.parse(String(row.payload)) as VfdRequest;
  return {
    ...payload,
    id: Number(row.id),
    reference: String(row.reference),
    status: String(row.status) as RequestStatus,
    assignedProduct: row.assigned_product ? String(row.assigned_product) : undefined,
    updatedAt: String(row.updated_at),
  };
}

export async function listRequests(db: D1Database, user: SessionUser): Promise<VfdRequest[]> {
  await ensureDatabase(db);
  const statement = user.role === "admin"
    ? db.prepare("SELECT * FROM vfd_requests ORDER BY created_at DESC, id DESC")
    : db.prepare("SELECT * FROM vfd_requests WHERE lower(requester_email) = ? OR entity = ? ORDER BY created_at DESC, id DESC")
      .bind(user.email.toLowerCase(), user.entity);
  const { results } = await statement.all();
  const documentStatement = user.role === "admin"
    ? db.prepare(`SELECT request_reference, filename FROM documents
        WHERE request_reference IS NOT NULL ORDER BY id ASC`)
    : db.prepare(`SELECT d.request_reference, d.filename FROM documents d
        JOIN vfd_requests r ON r.reference = d.request_reference
        WHERE d.request_reference IS NOT NULL
          AND (lower(r.requester_email) = ? OR r.entity = ?)
        ORDER BY d.id ASC`).bind(user.email.toLowerCase(), user.entity);
  const { results: documentRows } = await documentStatement.all<{ request_reference: string; filename: string }>();
  const attachments = new Map<string, string[]>();
  documentRows.forEach((row) => {
    const current = attachments.get(row.request_reference) ?? [];
    current.push(row.filename);
    attachments.set(row.request_reference, current);
  });
  return results.map((row) => {
    const request = rowToRequest(row);
    return { ...request, attachments: attachments.get(request.reference) ?? [] };
  });
}

async function nextReference(db: D1Database) {
  const counter = await db.prepare(`INSERT INTO counters (name, value) VALUES ('vfd_request', 43)
    ON CONFLICT(name) DO UPDATE SET value = value + 1 RETURNING value`).first<{ value: number }>();
  if (!counter) throw new Error("Request counter unavailable");
  return `VFD-${new Date().getUTCFullYear()}-${String(counter.value).padStart(4, "0")}`;
}

export async function findRequestBySubmission(db: D1Database, submissionId: string, user: SessionUser) {
  await ensureDatabase(db);
  const statement = user.role === "admin"
    ? db.prepare("SELECT * FROM vfd_requests WHERE submission_id = ?").bind(submissionId)
    : db.prepare("SELECT * FROM vfd_requests WHERE submission_id = ? AND lower(requester_email) = ?").bind(submissionId, user.email.toLowerCase());
  const row = await statement.first<Record<string, unknown>>();
  return row ? rowToRequest(row) : null;
}

export async function createRequest(db: D1Database, input: PersistedNewVfdRequest, submissionId: string): Promise<{ request: VfdRequest; created: boolean }> {
  await ensureDatabase(db);
  const reference = await nextReference(db);
  const now = new Date().toISOString();
  const full = { ...input, id: 0, reference, status: "Soumise" as const, createdAt: now, updatedAt: now };
  try {
    const result = await db.prepare(`INSERT INTO vfd_requests (
      reference, status, site, entity, workshop, application, need_type,
      motor_power_kw, nominal_voltage_v, quantity, criticality, desired_date,
      requester_email, submission_id, assigned_product, payload, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?) RETURNING *`)
      .bind(
        reference, full.status, full.site, full.entity, full.workshop, full.application,
        full.needType, full.motorPowerKw, full.nominalVoltageV, full.quantity,
        full.criticality, full.desiredDate, full.email, submissionId, JSON.stringify(full), now, now,
      ).first<Record<string, unknown>>();
    if (!result) throw new Error("Request insert failed");
    return { request: rowToRequest(result), created: true };
  } catch (error) {
    const existing = await db.prepare("SELECT * FROM vfd_requests WHERE submission_id = ? AND lower(requester_email) = ?")
      .bind(submissionId, input.email.toLowerCase()).first<Record<string, unknown>>();
    if (existing) return { request: rowToRequest(existing), created: false };
    throw error;
  }
}

export async function claimDocuments(db: D1Database, ids: number[], user: SessionUser) {
  await ensureDatabase(db);
  const placeholders = ids.map(() => "?").join(", ");
  const { results } = await db.prepare(`SELECT id, filename FROM documents
    WHERE id IN (${placeholders}) AND lower(uploaded_by) = ? AND request_reference IS NULL`)
    .bind(...ids, user.email.toLowerCase()).all<{ id: number; filename: string }>();
  if (results.length !== ids.length) {
    throw new Error("DOCUMENT_OWNERSHIP_MISMATCH");
  }
  const byId = new Map(results.map((row) => [Number(row.id), String(row.filename)]));
  return ids.map((id) => ({ id, filename: byId.get(id) as string }));
}

export async function attachDocuments(db: D1Database, ids: number[], reference: string, user: SessionUser) {
  const placeholders = ids.map(() => "?").join(", ");
  const result = await db.prepare(`UPDATE documents SET request_reference = ?
    WHERE id IN (${placeholders}) AND lower(uploaded_by) = ? AND request_reference IS NULL`)
    .bind(reference, ...ids, user.email.toLowerCase()).run();
  if (Number(result.meta.changes) !== ids.length) throw new Error("Document claim failed");
}

export async function removeFailedRequest(db: D1Database, reference: string) {
  await db.prepare("DELETE FROM vfd_requests WHERE reference = ?").bind(reference).run();
}

export async function updateRequest(
  db: D1Database,
  id: number,
  updates: Partial<Pick<VfdRequest, "status" | "assignedProduct">>,
) {
  await ensureDatabase(db);
  const current = await db.prepare("SELECT * FROM vfd_requests WHERE id = ?").bind(id).first<Record<string, unknown>>();
  if (!current) return null;
  const request = { ...rowToRequest(current), ...updates, updatedAt: new Date().toISOString() } as VfdRequest;
  const row = await db.prepare(`UPDATE vfd_requests SET status = ?, assigned_product = ?, payload = ?, updated_at = ? WHERE id = ? RETURNING *`)
    .bind(request.status, request.assignedProduct ?? null, JSON.stringify(request), request.updatedAt, id)
    .first<Record<string, unknown>>();
  return row ? rowToRequest(row) : null;
}

export async function listCatalogue(db: D1Database): Promise<CatalogueItem[]> {
  await ensureDatabase(db);
  const { results } = await db.prepare("SELECT * FROM catalogue_items ORDER BY power_kw ASC").all();
  return results.map((row) => ({ ...JSON.parse(String(row.payload)), id: Number(row.id) } as CatalogueItem));
}

export async function catalogueReferenceExists(db: D1Database, reference: string) {
  await ensureDatabase(db);
  const row = await db.prepare("SELECT 1 AS found FROM catalogue_items WHERE reference = ?").bind(reference).first<{ found: number }>();
  return Boolean(row?.found);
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

function rowToUserAccount(row: {
  id: number;
  full_name: string;
  email: string;
  entity: string;
  role: string;
  password_hash: string;
  password_salt: string;
  password_iterations: number;
}): StoredUserAccount {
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

export async function findUserAccountByEmail(db: D1Database, email: string) {
  await ensureDatabase(db);
  const row = await db.prepare(`SELECT id, full_name, email, entity, role, password_hash, password_salt, password_iterations
    FROM user_accounts WHERE lower(email) = ? AND status = 'active' LIMIT 1`)
    .bind(email.toLowerCase())
    .first<{
      id: number;
      full_name: string;
      email: string;
      entity: string;
      role: string;
      password_hash: string;
      password_salt: string;
      password_iterations: number;
    }>();
  return row ? rowToUserAccount(row) : null;
}

export async function registerEntityAccount(db: D1Database, input: SignupInput) {
  await ensureDatabase(db);
  const credential = await hashPassword(input.password);
  const result = await db.prepare(`INSERT INTO user_accounts (
    full_name, email, entity, function_title, phone, role,
    password_hash, password_salt, password_iterations, status
  ) VALUES (?, ?, ?, ?, ?, 'entity', ?, ?, ?, 'active')
    ON CONFLICT(email) DO NOTHING`)
    .bind(
      input.fullName,
      input.email,
      input.entity,
      input.functionTitle,
      input.phone,
      credential.hash,
      credential.salt,
      credential.iterations,
    )
    .run();
  return Number(result.meta.changes) === 1;
}

export async function createUserSession(db: D1Database, accountId: number) {
  await ensureDatabase(db);
  const token = randomSessionToken();
  const tokenHash = await hashSessionToken(token);
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1_000).toISOString();
  await db.batch([
    db.prepare("DELETE FROM user_sessions WHERE datetime(expires_at) <= CURRENT_TIMESTAMP"),
    db.prepare("INSERT INTO user_sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)")
      .bind(tokenHash, accountId, expiresAt),
  ]);
  return { token, expiresAt };
}

export async function resolveUserSession(db: D1Database, token: string): Promise<SessionUser | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  await ensureDatabase(db);
  const tokenHash = await hashSessionToken(token);
  const row = await db.prepare(`SELECT a.id, a.full_name, a.email, a.entity, a.role
    FROM user_sessions s
    JOIN user_accounts a ON a.id = s.account_id
    WHERE s.token_hash = ? AND datetime(s.expires_at) > CURRENT_TIMESTAMP AND a.status = 'active'
    LIMIT 1`)
    .bind(tokenHash)
    .first<{ id: number; full_name: string; email: string; entity: string; role: string }>();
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

export async function revokeUserSession(db: D1Database, token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return;
  await ensureDatabase(db);
  await db.prepare("DELETE FROM user_sessions WHERE token_hash = ?")
    .bind(await hashSessionToken(token))
    .run();
}

export async function consumeRateLimit(
  db: D1Database,
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
) {
  await ensureDatabase(db);
  const fingerprint = new Uint8Array(await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${scope}:${identifier}`),
  ));
  const keyHash = [...fingerprint].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const expiry = `-${windowSeconds} seconds`;
  const row = await db.prepare(`INSERT INTO security_rate_limits (key_hash, window_start, attempts)
    VALUES (?, CURRENT_TIMESTAMP, 1)
    ON CONFLICT(key_hash) DO UPDATE SET
      attempts = CASE WHEN window_start <= datetime('now', ?) THEN 1 ELSE attempts + 1 END,
      window_start = CASE WHEN window_start <= datetime('now', ?) THEN CURRENT_TIMESTAMP ELSE window_start END
    RETURNING attempts`)
    .bind(keyHash, expiry, expiry)
    .first<{ attempts: number }>();
  return Number(row?.attempts ?? limit + 1) <= limit;
}

export async function recordAudit(
  db: D1Database,
  user: SessionUser,
  action: string,
  targetType: string,
  targetId: string,
  sourceIp: string,
  details: Record<string, unknown> = {},
) {
  try {
    await ensureDatabase(db);
    await db.prepare(`INSERT INTO audit_logs (actor_id, actor_email, action, target_type, target_id, source_ip, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(user.id, user.email, action, targetType, targetId, sourceIp, JSON.stringify(details)).run();
  } catch (error) {
    console.error("Audit log write failed", { action, targetType, targetId, error });
  }
}
