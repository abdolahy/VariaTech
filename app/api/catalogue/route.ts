import { env } from "cloudflare:workers";
import { apiFailure, json } from "../../../lib/api";
import { authenticate } from "../../../lib/auth";
import { listCatalogue } from "../../../lib/database";
import { publicCatalogueItem } from "../../../lib/privacy";

export async function GET(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const user = await authenticate(request);
    const rows = await listCatalogue(env.DB);
    return json({ items: user.role === "admin" ? rows : rows.map(publicCatalogueItem), requestId });
  } catch (error) {
    return apiFailure(error, requestId);
  }
}
