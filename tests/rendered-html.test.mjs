import assert from "node:assert/strict";
import test from "node:test";

async function loadWorker() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker;
}

async function render(pathname = "/") {
  const worker = await loadWorker();
  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("renders the VARIA Drive landing page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.match(response.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  const html = await response.text();
  assert.match(html, /<title>VARIA Drive — Recensement VFD(?: · VARIA Drive)?<\/title>/i);
  assert.match(html, /Du besoin moteur/);
  assert.match(html, /href="\/catalogue"/);
  assert.match(html, /prototype conçu, assemblé et testé/i);
  assert.match(html, /variatech-industrial-motion\.mp4/);
  assert.match(html, /variatech-industrial-motion-mobile\.mp4/);
  assert.match(html, /variatech-industrial-poster\.jpg/);
  assert.match(html, /variatech-logo\.jpeg/);
  assert.match(html, /href="\/login"/);
  assert.match(html, /href="\/signup"/);
  assert.match(html, /Créer un compte/);
  assert.doesNotMatch(html, /Consolidation/);
  assert.doesNotMatch(html, /ACCÈS SÉCURISÉ|DONNÉES CLOISONNÉES|TRACÉ D.AUDIT/i);
  assert.doesNotMatch(html, /Choisissez votre espace/);
  assert.doesNotMatch(html, /href="\/admin"/);
  assert.doesNotMatch(html, /Référence partenaire/);
  assert.doesNotMatch(html, /Coût d’achat/);
  assert.doesNotMatch(html, /OEM-|purchaseCost|partnerReference/);
});

test("renders the sanitized public catalogue on its own page", async () => {
  const response = await render("/catalogue");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /CATALOGUE TECHNIQUE/);
  assert.match(html, /VDX-400-014/);
  assert.doesNotMatch(html, /OEM-|purchaseCost|partnerReference|Coût d’achat/);
});
