import { env } from "cloudflare:workers";
import { apiFailure, json, readJson } from "../../../lib/api";
import { ApiError, assertMutationRequest } from "../../../lib/auth";

type RuntimeEnv = { DB: D1Database };

function clean(value: unknown, max = 160) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    assertMutationRequest(request);
    const body = await readJson<Record<string, unknown>>(request, 8_000);
    const fullName = clean(body.fullName, 120);
    const email = clean(body.email, 160).toLowerCase();
    const entity = clean(body.entity, 120);
    const functionTitle = clean(body.functionTitle, 120);
    const phone = clean(body.phone, 40);

    if (fullName.length < 3) throw new ApiError(400, "INVALID_NAME", "Renseignez votre nom complet.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, "INVALID_EMAIL", "Adresse professionnelle invalide.");
    if (entity.length < 2) throw new ApiError(400, "INVALID_ENTITY", "Renseignez votre entité.");

    const db = (env as unknown as RuntimeEnv).DB;
    const existing = await db.prepare("SELECT id, status FROM access_requests WHERE email = ? LIMIT 1").bind(email).first<{ id: number; status: string }>();
    if (existing) {
      return json({ ok: true, pending: existing.status === "pending", requestId });
    }

    await db.prepare(`
      INSERT INTO access_requests (full_name, email, entity, function_title, phone, status)
      VALUES (?, ?, ?, ?, ?, 'pending')
    `).bind(fullName, email, entity, functionTitle, phone).run();

    return json({ ok: true, pending: true, requestId }, { status: 201 });
  } catch (error) {
    return apiFailure(error, requestId);
  }
}
