import { env } from "cloudflare:workers";
import { ensureDatabase } from "../../../lib/database";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "Fichier requis." }, { status: 400 });
    if (!allowedTypes.has(file.type)) return Response.json({ error: "Format accepté : JPG, PNG, WEBP ou PDF." }, { status: 400 });
    if (file.size > 10 * 1024 * 1024) return Response.json({ error: "Le fichier dépasse 10 Mo." }, { status: 400 });

    const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").toLowerCase();
    const objectKey = `vfd/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
    await env.FILES.put(objectKey, file.stream(), { httpMetadata: { contentType: file.type } });
    await ensureDatabase(env.DB);
    await env.DB.prepare("INSERT INTO documents (object_key, filename, content_type, size) VALUES (?, ?, ?, ?)")
      .bind(objectKey, file.name, file.type, file.size).run();
    return Response.json({ key: objectKey, filename: file.name }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Erreur d'envoi" }, { status: 500 });
  }
}
