import { getStore } from "@netlify/blobs";
import { apiFailure, json, readJson } from "../../../lib/api";
import { ApiError, assertMutationRequest, authenticate, clientAddress } from "../../../lib/auth";
import { database, ensureDatabase, recordAudit } from "../../../lib/database";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const formats = {
  ".jpg": { mime: "image/jpeg", signature: (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  ".jpeg": { mime: "image/jpeg", signature: (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  ".png": { mime: "image/png", signature: (bytes: Uint8Array) => bytes.slice(0, 8).every((byte, index) => byte === [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a][index]) },
  ".webp": { mime: "image/webp", signature: (bytes: Uint8Array) => new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP" },
  ".pdf": { mime: "application/pdf", signature: (bytes: Uint8Array) => new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-" },
} as const;

type Extension = keyof typeof formats;

function extensionOf(filename: string): Extension | null {
  const index = filename.lastIndexOf(".");
  const extension = index >= 0 ? filename.slice(index).toLowerCase() : "";
  return extension in formats ? extension as Extension : null;
}

function fileStore() {
  return getStore("varia-drive-files");
}

export async function GET(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const user = await authenticate(request);
    const url = new URL(request.url);
    const reference = url.searchParams.get("reference")?.trim() ?? "";
    const filename = url.searchParams.get("filename")?.trim() ?? "";
    if (!/^VFD-\d{4}-\d{4,}$/.test(reference) || !filename || filename.length > 180) {
      throw new ApiError(400, "INVALID_DOCUMENT_REFERENCE", "La référence du document est invalide.");
    }

    await ensureDatabase();
    const sql = database();
    const rows = user.role === "admin"
      ? await sql`SELECT d.id, d.object_key, d.filename, d.content_type, d.size
          FROM documents d
          WHERE d.request_reference = ${reference} AND d.filename = ${filename}
          LIMIT 1`
      : await sql`SELECT d.id, d.object_key, d.filename, d.content_type, d.size
          FROM documents d
          JOIN vfd_requests r ON r.reference = d.request_reference
          WHERE d.request_reference = ${reference} AND d.filename = ${filename}
            AND (lower(r.requester_email) = ${user.email.toLowerCase()} OR r.entity = ${user.entity})
          LIMIT 1`;
    const document = rows[0];
    if (!document) throw new ApiError(404, "DOCUMENT_NOT_FOUND", "Ce document est introuvable ou non autorisé.");

    const stored = await fileStore().get(String(document.object_key), { type: "arrayBuffer", consistency: "strong" });
    if (!stored) throw new ApiError(404, "DOCUMENT_CONTENT_NOT_FOUND", "Le contenu de ce document est indisponible.");
    await recordAudit(user, "document.downloaded", "document", String(document.id), clientAddress(request), { reference });

    return new Response(stored, {
      status: 200,
      headers: {
        "content-type": String(document.content_type),
        "content-length": String(document.size),
        "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(String(document.filename))}`,
        "cache-control": "private, no-store, max-age=0",
        "x-content-type-options": "nosniff",
        "x-request-id": requestId,
      },
    });
  } catch (error) {
    return apiFailure(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  let storedKey: string | null = null;
  try {
    assertMutationRequest(request);
    const user = await authenticate(request);
    const declared = Number(request.headers.get("content-length") ?? 0);
    if (!Number.isFinite(declared) || declared <= 0) throw new ApiError(411, "CONTENT_LENGTH_REQUIRED", "La taille du fichier doit être indiquée.");
    if (declared > MAX_FILE_BYTES + 256_000) throw new ApiError(413, "FILE_TOO_LARGE", "Le fichier dépasse 8 Mo.");

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "FILE_REQUIRED", "Aucun fichier n’a été reçu.");
    const unsafeFilename = [...file.name].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127);
    if (!file.name || file.name.length > 180 || file.size <= 0 || unsafeFilename) {
      throw new ApiError(400, "INVALID_FILE", "Le nom ou le contenu du fichier est invalide.");
    }
    if (file.size > MAX_FILE_BYTES) throw new ApiError(413, "FILE_TOO_LARGE", "Le fichier dépasse 8 Mo.");

    const extension = extensionOf(file.name);
    if (!extension) throw new ApiError(415, "FILE_TYPE_NOT_ALLOWED", "Format accepté : JPG, PNG, WEBP ou PDF.");
    const format = formats[extension];
    if (file.type.toLowerCase() !== format.mime) throw new ApiError(415, "FILE_TYPE_MISMATCH", "Le type déclaré du fichier ne correspond pas à son extension.");
    const signature = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (!format.signature(signature)) throw new ApiError(415, "FILE_SIGNATURE_MISMATCH", "La signature du fichier est invalide.");

    const date = new Date().toISOString().slice(0, 10);
    storedKey = `vfd/${date}/${crypto.randomUUID()}${extension}`;
    await fileStore().set(storedKey, file, {
      metadata: { contentType: format.mime, filename: file.name, uploadedBy: user.email },
      onlyIfNew: true,
    });
    await ensureDatabase();
    const [row] = await database()`INSERT INTO documents (
      object_key, filename, content_type, size, uploaded_by
    ) VALUES (
      ${storedKey}, ${file.name}, ${format.mime}, ${file.size}, ${user.email}
    ) RETURNING id`;
    if (!row) throw new Error("Document metadata insert failed");
    await recordAudit(user, "document.uploaded", "document", String(row.id), clientAddress(request), {
      contentType: format.mime,
      size: file.size,
    });
    return json({ document: { id: Number(row.id), filename: file.name, size: file.size }, requestId }, { status: 201 });
  } catch (error) {
    if (storedKey) await fileStore().delete(storedKey).catch(() => undefined);
    return apiFailure(error, requestId);
  }
}

export async function DELETE(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    assertMutationRequest(request);
    const user = await authenticate(request);
    const body = await readJson<{ ids?: unknown }>(request, 2_000);
    if (!Array.isArray(body.ids) || !body.ids.length || body.ids.length > 12) {
      throw new ApiError(400, "INVALID_DOCUMENTS", "La liste de documents est invalide.");
    }
    const ids = body.ids.map(Number);
    if (ids.some((id) => !Number.isSafeInteger(id) || id < 1) || new Set(ids).size !== ids.length) {
      throw new ApiError(400, "INVALID_DOCUMENTS", "La liste de documents est invalide.");
    }
    await ensureDatabase();
    const sql = database();
    const rows = await sql`SELECT id, object_key FROM documents
      WHERE id IN ${sql(ids)} AND lower(uploaded_by) = ${user.email.toLowerCase()}
        AND request_reference IS NULL`;
    if (!rows.length) return json({ deleted: 0, requestId });
    await Promise.all(rows.map((document) => fileStore().delete(String(document.object_key))));
    const ownedIds = rows.map((document) => Number(document.id));
    await sql`DELETE FROM documents WHERE id IN ${sql(ownedIds)} AND request_reference IS NULL`;
    await recordAudit(user, "document.discarded", "document", ownedIds.join(","), clientAddress(request), { count: ownedIds.length });
    return json({ deleted: ownedIds.length, requestId });
  } catch (error) {
    return apiFailure(error, requestId);
  }
}
