import { env } from "cloudflare:workers";
import { demoCatalogue, demoRequests } from "./demo-data";
import type { CatalogueItem, PersistedNewVfdRequest, RequestStatus, SessionUser, VfdRequest } from "./types";

let ready: Promise<void> | null = null;

function shouldSeedDemoData() {
  const config = env as unknown as { ENVIRONMENT?: string; DEV_SEED_DATA?: string };
  return config.ENVIRONMENT === "development" && config.DEV_SEED_DATA === "true";
}

export function ensureDatabase(db: D1Database) {
  if (!ready) ready = initialize(db).catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

async function initialize(db: D1Database) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS vfd_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'Soumise',
      site TEXT NOT NULL,
      entity TEXT NOT NULL,
      workshop TEXT NOT NULL DEFAULT '',
      application TEXT NOT NULL,
      need_type TEXT NOT NULL,
      motor_power_kw REAL NOT NULL,
      nominal_voltage_v REAL NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      criticality TEXT NOT NULL DEFAULT 'Moyenne',
      desired_date TEXT NOT NULL,
      requester_email TEXT NOT NULL,
      submission_id TEXT,
      assigned_product TEXT,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS catalogue_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      power_kw REAL NOT NULL,
      voltage_v REAL NOT NULL,
      current_a REAL NOT NULL,
      status TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_reference TEXT,
      object_key TEXT NOT NULL UNIQUE,
      filename TEXT NOT NULL,
      content_type TEXT NOT NULL,
      size INTEGER NOT NULL,
      uploaded_by TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS counters (
      name TEXT PRIMARY KEY,
      value INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id TEXT NOT NULL,
      actor_email TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      source_ip TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_vfd_requests_status ON vfd_requests(status)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_vfd_requests_entity_date ON vfd_requests(entity, desired_date)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_vfd_requests_power_voltage ON vfd_requests(motor_power_kw, nominal_voltage_v)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_vfd_requests_requester ON vfd_requests(requester_email)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_documents_request ON documents(request_reference)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON audit_logs(target_type, target_id, created_at)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_email, created_at)"),
  ]);

  const documentColumns = await db.prepare("PRAGMA table_info(documents)").all<{ name: string }>();
  if (!documentColumns.results.some((column) => column.name === "uploaded_by")) {
    try {
      await db.prepare("ALTER TABLE documents ADD COLUMN uploaded_by TEXT").run();
    } catch (error) {
      const refreshed = await db.prepare("PRAGMA table_info(documents)").all<{ name: string }>();
      if (!refreshed.results.some((column) => column.name === "uploaded_by")) throw error;
    }
  }
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_documents_uploader ON documents(uploaded_by)").run();

  const requestColumns = await db.prepare("PRAGMA table_info(vfd_requests)").all<{ name: string }>();
  if (!requestColumns.results.some((column) => column.name === "submission_id")) {
    try {
      await db.prepare("ALTER TABLE vfd_requests ADD COLUMN submission_id TEXT").run();
    } catch (error) {
      const refreshed = await db.prepare("PRAGMA table_info(vfd_requests)").all<{ name: string }>();
      if (!refreshed.results.some((column) => column.name === "submission_id")) throw error;
    }
  }
  await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_vfd_requests_submission ON vfd_requests(submission_id) WHERE submission_id IS NOT NULL").run();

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
