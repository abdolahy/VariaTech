import { env } from "cloudflare:workers";
import { json } from "../../../lib/api";

export async function GET() {
  try {
    await env.DB.prepare("SELECT 1").first();
    return json({ status: "healthy", timestamp: new Date().toISOString() });
  } catch {
    return json({ status: "unavailable", timestamp: new Date().toISOString() }, { status: 503 });
  }
}
