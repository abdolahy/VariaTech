import { env } from "cloudflare:workers";
import { apiFailure, json, readJson } from "../../../lib/api";
import { ApiError, assertMutationRequest, authenticate, clientAddress, requireRole } from "../../../lib/auth";
import { attachDocuments, catalogueReferenceExists, claimDocuments, createRequest, findRequestBySubmission, listRequests, recordAudit, removeFailedRequest, updateRequest } from "../../../lib/database";
import { publicRequest } from "../../../lib/privacy";
import { validateNewRequest, validateRequestUpdate } from "../../../lib/validation";

export async function GET(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const user = await authenticate(request);
    const rows = await listRequests(env.DB, user);
    return json({ requests: user.role === "admin" ? rows : rows.map(publicRequest), requestId });
  } catch (error) {
    return apiFailure(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    assertMutationRequest(request);
    const user = await authenticate(request);
    const submissionId = request.headers.get("x-idempotency-key") ?? "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId)) {
      throw new ApiError(400, "INVALID_IDEMPOTENCY_KEY", "L’identifiant de soumission est invalide.");
    }
    const previous = await findRequestBySubmission(env.DB, submissionId, user);
    if (previous) return json({ request: user.role === "admin" ? previous : publicRequest(previous), requestId, repeated: true });
    const input = validateNewRequest(await readJson(request));
    let documents: { id: number; filename: string }[];
    try {
      documents = await claimDocuments(env.DB, input.documentIds, user);
    } catch {
      throw new ApiError(400, "INVALID_DOCUMENTS", "Une ou plusieurs pièces jointes sont invalides ou n’appartiennent pas à votre session.");
    }
    const { documentIds, ...validated } = input;
    const securedInput = {
      ...validated,
      email: user.email,
      entity: user.role === "entity" ? user.entity : input.entity,
      attachments: documents.map((document) => document.filename),
    };
    const result = await createRequest(env.DB, securedInput, submissionId);
    const created = result.request;
    if (!result.created) return json({ request: user.role === "admin" ? created : publicRequest(created), requestId, repeated: true });
    try {
      await attachDocuments(env.DB, documentIds, created.reference, user);
    } catch (error) {
      await removeFailedRequest(env.DB, created.reference);
      throw error;
    }
    await recordAudit(env.DB, user, "request.created", "vfd_request", created.reference, clientAddress(request), {
      entity: created.entity,
      quantity: created.quantity,
      motorPowerKw: created.motorPowerKw,
    });
    return json({ request: user.role === "admin" ? created : publicRequest(created), requestId }, { status: 201 });
  } catch (error) {
    return apiFailure(error, requestId);
  }
}

export async function PATCH(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    assertMutationRequest(request);
    const user = await authenticate(request);
    requireRole(user, "admin");
    const payload = validateRequestUpdate(await readJson(request));
    if (payload.assignedProduct && !await catalogueReferenceExists(env.DB, payload.assignedProduct)) {
      throw new ApiError(400, "UNKNOWN_PRODUCT", "La référence VARIATECH sélectionnée n’existe pas dans le catalogue.");
    }
    const updated = await updateRequest(env.DB, payload.id, {
      ...(payload.status ? { status: payload.status } : {}),
      ...(payload.assignedProduct !== undefined ? { assignedProduct: payload.assignedProduct || undefined } : {}),
    });
    if (!updated) return json({ error: "Demande introuvable.", code: "NOT_FOUND", requestId }, { status: 404 });
    await recordAudit(env.DB, user, "request.updated", "vfd_request", updated.reference, clientAddress(request), {
      status: payload.status,
      assignedProduct: payload.assignedProduct,
    });
    return json({ request: updated, requestId });
  } catch (error) {
    return apiFailure(error, requestId);
  }
}
