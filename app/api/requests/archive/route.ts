import { getStore } from "@netlify/blobs";
import JSZip from "jszip";
import { apiFailure } from "../../../../lib/api";
import { ApiError, authenticate, clientAddress, requireRole } from "../../../../lib/auth";
import { database, ensureDatabase, recordAudit } from "../../../../lib/database";
import { consolidationCsv, formatRequestDossier } from "../../../../lib/dossier";
import type { RequestStatus, VfdRequest } from "../../../../lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

function safeFilename(value: string) {
  return value.normalize("NFKC").replace(/[^a-zA-Z0-9._ -]/g, "_").replace(/\s+/g, " ").slice(0, 150) || "document";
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
    attachments: payload.attachments ?? [],
    updatedAt: timestamp(row.updated_at),
  };
}

async function addDocuments(
  folder: JSZip,
  documents: Array<Record<string, unknown>>,
  store: ReturnType<typeof getStore>,
) {
  const usedNames = new Set<string>();
  const missing: string[] = [];
  for (const document of documents) {
    const original = String(document.filename);
    const content = await store.get(String(document.object_key), { type: "arrayBuffer", consistency: "strong" });
    if (!content) {
      missing.push(original);
      continue;
    }
    const base = safeFilename(original);
    let filename = base;
    let suffix = 2;
    while (usedNames.has(filename.toLowerCase())) {
      const dot = base.lastIndexOf(".");
      filename = dot > 0 ? `${base.slice(0, dot)}-${suffix}${base.slice(dot)}` : `${base}-${suffix}`;
      suffix += 1;
    }
    usedNames.add(filename.toLowerCase());
    folder.file(filename, content);
  }
  if (missing.length) folder.file("PIECES-MANQUANTES.txt", missing.map((name) => `- ${name}`).join("\n"));
}

async function addRequestFolder(
  zip: JSZip,
  folderName: string,
  request: VfdRequest,
  documents: Array<Record<string, unknown>>,
  store: ReturnType<typeof getStore>,
) {
  const folder = zip.folder(folderName);
  if (!folder) return;
  folder.file(`${request.reference}-demande.json`, JSON.stringify(request, null, 2));
  folder.file(`${request.reference}-fiche.txt`, formatRequestDossier(request));
  const docs = folder.folder("documents");
  if (docs) await addDocuments(docs, documents, store);
}

function zipResponse(archive: Uint8Array, filename: string, requestId: string) {
  return new Response(Buffer.from(archive), {
    headers: {
      "content-type": "application/zip",
      "content-length": String(archive.byteLength),
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "private, no-store, max-age=0",
      "x-content-type-options": "nosniff",
      "x-request-id": requestId,
    },
  });
}

export async function GET(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const user = await authenticate(request);
    requireRole(user, "admin");
    const url = new URL(request.url);
    const reference = url.searchParams.get("reference")?.trim() ?? "";
    const scope = url.searchParams.get("scope")?.trim() ?? "";
    const consolidated = scope === "consolidated" || scope === "all";
    if (!consolidated && !/^VFD-\d{4}-\d{4,}$/.test(reference)) {
      throw new ApiError(400, "INVALID_REQUEST_REFERENCE", "Indiquez une référence de demande ou scope=consolidated.");
    }

    await ensureDatabase();
    const sql = database();
    const store = getStore("varia-drive-files");
    const zip = new JSZip();

    if (consolidated) {
      const rows = await sql`SELECT * FROM vfd_requests ORDER BY created_at DESC, id DESC`;
      const documents = await sql`SELECT request_reference, object_key, filename, content_type, size
        FROM documents WHERE request_reference IS NOT NULL ORDER BY id ASC`;
      const byReference = new Map<string, Array<Record<string, unknown>>>();
      documents.forEach((document) => {
        const key = String(document.request_reference);
        byReference.set(key, [...(byReference.get(key) ?? []), document]);
      });
      const requests = rows.map((row) => {
        const item = rowToRequest(row);
        item.attachments = (byReference.get(item.reference) ?? []).map((document) => String(document.filename));
        return item;
      });
      zip.file("README.txt", `Archive consolidée VARIA Drive\n${requests.length} commande(s)\nGénérée le ${new Date().toISOString()}\n`);
      zip.file("consolidation.csv", consolidationCsv(requests));
      for (const item of requests) {
        await addRequestFolder(zip, `commandes/${item.reference}`, item, byReference.get(item.reference) ?? [], store);
      }
      const archive = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } });
      await recordAudit(user, "requests.archive_downloaded", "vfd_request", "consolidated", clientAddress(request), {
        requestCount: requests.length,
      });
      const day = new Date().toISOString().slice(0, 10);
      return zipResponse(archive, `varia-drive-commandes-${day}.zip`, requestId);
    }

    const [requestRow] = await sql`SELECT * FROM vfd_requests WHERE reference = ${reference} LIMIT 1`;
    if (!requestRow) throw new ApiError(404, "REQUEST_NOT_FOUND", "Cette demande est introuvable.");
    const documents = await sql`SELECT id, object_key, filename, content_type, size
      FROM documents WHERE request_reference = ${reference} ORDER BY id ASC`;
    const item = rowToRequest(requestRow);
    item.attachments = documents.map((document) => String(document.filename));
    await addRequestFolder(zip, item.reference, item, documents, store);
    const archive = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } });
    await recordAudit(user, "request.archive_downloaded", "vfd_request", reference, clientAddress(request), {
      documentCount: documents.length,
    });
    return zipResponse(archive, `${reference}-dossier.zip`, requestId);
  } catch (error) {
    return apiFailure(error, requestId);
  }
}
