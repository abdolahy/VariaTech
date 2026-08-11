import { env } from "cloudflare:workers";
import { createRequest, listRequests, updateRequest } from "../../../lib/database";
import type { NewVfdRequest, RequestStatus } from "../../../lib/types";
import { REQUEST_STATUSES } from "../../../lib/types";

export async function GET() {
  try {
    return Response.json({ requests: await listRequests(env.DB) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Erreur de lecture" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const input = (await request.json()) as NewVfdRequest;
    if (!input.site || !input.entity || !input.email || !input.application) {
      return Response.json({ error: "Les informations d'identification sont incomplètes." }, { status: 400 });
    }
    if (!(input.motorPowerKw > 0) || !(input.nominalVoltageV > 0) || !(input.quantity > 0)) {
      return Response.json({ error: "Puissance, tension et quantité doivent être supérieures à zéro." }, { status: 400 });
    }
    if (!input.attachments?.length) {
      return Response.json({ error: "La photo de la plaque signalétique est obligatoire." }, { status: 400 });
    }
    return Response.json({ request: await createRequest(env.DB, input) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Erreur de création" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const payload = (await request.json()) as { id?: number; status?: RequestStatus; assignedProduct?: string };
    if (!payload.id) return Response.json({ error: "Identifiant requis." }, { status: 400 });
    if (payload.status && !REQUEST_STATUSES.includes(payload.status)) {
      return Response.json({ error: "Statut invalide." }, { status: 400 });
    }
    const updated = await updateRequest(env.DB, payload.id, {
      ...(payload.status ? { status: payload.status } : {}),
      ...(payload.assignedProduct !== undefined ? { assignedProduct: payload.assignedProduct } : {}),
    });
    if (!updated) return Response.json({ error: "Demande introuvable." }, { status: 404 });
    return Response.json({ request: updated });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Erreur de mise à jour" }, { status: 500 });
  }
}
