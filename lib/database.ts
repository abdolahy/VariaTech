import { demoCatalogue, demoRequests } from "./demo-data";
import type { CatalogueItem, NewVfdRequest, RequestStatus, VfdRequest } from "./types";

let ready: Promise<void> | null = null;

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
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_vfd_requests_status ON vfd_requests(status)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_vfd_requests_entity_date ON vfd_requests(entity, desired_date)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_vfd_requests_power_voltage ON vfd_requests(motor_power_kw, nominal_voltage_v)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_documents_request ON documents(request_reference)"),
  ]);

  const requestCount = await db.prepare("SELECT COUNT(*) AS count FROM vfd_requests").first<{ count: number }>();
  if (!requestCount?.count) {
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
  if (!catalogueCount?.count) {
    await db.batch(demoCatalogue.map((item) => db.prepare(`INSERT INTO catalogue_items (
      reference, name, power_kw, voltage_v, current_a, status, payload
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(item.reference, item.name, item.powerKw, item.voltageV, item.currentA, item.status, JSON.stringify(item))));
  }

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

export async function listRequests(db: D1Database): Promise<VfdRequest[]> {
  await ensureDatabase(db);
  const { results } = await db.prepare("SELECT * FROM vfd_requests ORDER BY created_at DESC, id DESC").all();
  return results.map((row) => rowToRequest(row));
}

export async function createRequest(db: D1Database, input: NewVfdRequest): Promise<VfdRequest> {
  await ensureDatabase(db);
  const latest = await db.prepare("SELECT MAX(id) AS id FROM vfd_requests").first<{ id: number | null }>();
  const next = (latest?.id ?? 0) + 1;
  const year = new Date().getFullYear();
  const reference = `VFD-${year}-${String(next + 42).padStart(4, "0")}`;
  const now = new Date().toISOString();
  const full: VfdRequest = { ...input, id: next, reference, status: "Soumise", createdAt: now, updatedAt: now };
  const result = await db.prepare(`INSERT INTO vfd_requests (
    reference, status, site, entity, workshop, application, need_type,
    motor_power_kw, nominal_voltage_v, quantity, criticality, desired_date,
    requester_email, assigned_product, payload, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`)
    .bind(
      reference, full.status, full.site, full.entity, full.workshop, full.application,
      full.needType, full.motorPowerKw, full.nominalVoltageV, full.quantity,
      full.criticality, full.desiredDate, full.email, full.assignedProduct ?? null,
      JSON.stringify(full), now, now,
    ).first<Record<string, unknown>>();
  if (!result) throw new Error("La demande n'a pas pu être créée.");
  return rowToRequest(result);
}

export async function updateRequest(
  db: D1Database,
  id: number,
  updates: Partial<Pick<VfdRequest, "status" | "assignedProduct">> & Record<string, unknown>,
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
