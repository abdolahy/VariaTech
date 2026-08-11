import { env } from "cloudflare:workers";
import { listCatalogue } from "../../../lib/database";

export async function GET() {
  try {
    return Response.json({ items: await listCatalogue(env.DB) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Erreur de lecture" }, { status: 500 });
  }
}
