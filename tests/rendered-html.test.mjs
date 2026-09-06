import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render(pathname = "/") {
  const file = pathname === "/" ? "index.html" : `${pathname.replace(/^\//, "")}.html`;
  return readFile(new URL(`../.next/server/app/${file}`, import.meta.url), "utf8");
}

test("renders the current VARIA Drive landing page", async () => {
  const html = await render();
  assert.match(html, /<title>VARIA Drive — Recensement VFD(?: · VARIA Drive)?<\/title>/i);
  assert.match(html, /Du besoin/);
  assert.match(html, /à la bonne fréquence/);
  assert.match(html, /4 étapes/);
  assert.match(html, /variatech-logo-transparent\.png/);
  assert.match(html, /href="\/login"/);
  assert.match(html, /href="\/signup"/);
  assert.doesNotMatch(html, /href="\/catalogue"/);
  assert.doesNotMatch(html, /Un système de décision/);
  assert.doesNotMatch(html, /400 \/ 690 V/);
  assert.doesNotMatch(html, /Référence partenaire|Coût d’achat|OEM-|purchaseCost|partnerReference/);
});

test("renders the sanitized catalogue route without partner data", async () => {
  const html = await render("/catalogue");
  assert.match(html, /CATALOGUE TECHNIQUE/);
  assert.match(html, /VDX-400-014/);
  assert.doesNotMatch(html, /OEM-|purchaseCost|partnerReference|Coût d’achat/);
});

test("configures private application routes with Netlify security headers", async () => {
  const config = await readFile(new URL("../netlify.toml", import.meta.url), "utf8");
  assert.match(config, /X-Frame-Options = "DENY"/);
  assert.match(config, /for = "\/portal\/\*"/);
  assert.match(config, /for = "\/admin\/\*"/);
  assert.match(config, /for = "\/api\/\*"/);
  assert.match(config, /Cache-Control = "private, no-store, max-age=0"/);
});
