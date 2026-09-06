import { database } from "../../../lib/database";
import { json } from "../../../lib/api";

export async function GET() {
  try {
    await database()`SELECT 1`;
    return json({ status: "healthy", timestamp: new Date().toISOString() });
  } catch {
    return json({ status: "unavailable", timestamp: new Date().toISOString() }, { status: 503 });
  }
}
