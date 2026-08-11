import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

test.skip(!process.env.CAPTURE_PREVIEWS, "Aperçus générés uniquement sur demande.");

test("génère les aperçus de connexion, du portail et de l’administration", async ({ page }) => {
  const previewDirectory = path.resolve("docs/previews");
  await mkdir(previewDirectory, { recursive: true });

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Les besoins terrain, structurés pour décision." })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "connexion.png"), fullPage: true, animations: "disabled" });

  await page.context().addCookies([{ name: "varia_dev_role", value: "entity", domain: "127.0.0.1", path: "/" }]);
  await page.goto("/portal");
  await expect(page.getByText("PORTAIL ENTITÉ", { exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "portail-entite.png"), fullPage: true, animations: "disabled" });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/portal");
  await expect(page.getByRole("navigation", { name: "Navigation mobile" })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "portail-mobile.png"), fullPage: true, animations: "disabled" });

  await page.context().addCookies([{ name: "varia_dev_role", value: "admin", domain: "127.0.0.1", path: "/" }]);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/admin");
  await expect(page.getByText("CENTRE DE PILOTAGE", { exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "administration.png"), fullPage: true, animations: "disabled" });
});
