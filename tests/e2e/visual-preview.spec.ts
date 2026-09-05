import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { loginAdminThroughApi, signupAndLoginEntity } from "./auth-helpers";

test.skip(!process.env.CAPTURE_PREVIEWS, "Aperçus générés uniquement sur demande.");

test("génère les aperçus publics, du portail et de l’administration", async ({ page }) => {
  const previewDirectory = path.resolve("docs/previews");
  await mkdir(previewDirectory, { recursive: true });

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Le bon variateur/ })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "connexion.png"), fullPage: true, animations: "disabled" });

  await page.goto("/catalogue");
  await expect(page.getByRole("heading", { name: "Choisir commence par comprendre." })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "catalogue-public.png"), fullPage: true, animations: "disabled" });

  await page.goto("/signup");
  await expect(page.getByRole("heading", { name: "Créer votre compte" })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "inscription.png"), fullPage: true, animations: "disabled" });

  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Se connecter" })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "connexion-entite.png"), fullPage: true, animations: "disabled" });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Le bon variateur/ })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "accueil-mobile.png"), fullPage: true, animations: "disabled" });

  await signupAndLoginEntity(page, `qa.preview.${Date.now()}@ocpgroup.ma`);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/portal");
  await expect(page.getByRole("complementary").getByText("PORTAIL ENTITÉ", { exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "portail-entite.png"), fullPage: true, animations: "disabled" });

  await page.getByRole("button", { name: "Mes demandes" }).click();
  await page.screenshot({ path: path.join(previewDirectory, "demandes-entite.png"), fullPage: true, animations: "disabled" });
  await page.getByRole("button", { name: /Créer une demande|Nouvelle demande/ }).first().click();
  await expect(page.getByRole("dialog", { name: "Demande de variateur de vitesse" })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "nouvelle-demande.png"), fullPage: true, animations: "disabled" });
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/portal");
  await expect(page.getByRole("navigation", { name: "Navigation mobile" })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "portail-mobile.png"), fullPage: true, animations: "disabled" });

  await loginAdminThroughApi(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/admin");
  await expect(page.getByText("CENTRE DE PILOTAGE", { exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(previewDirectory, "administration.png"), fullPage: true, animations: "disabled" });
  await page.getByRole("button", { name: "Qualification" }).click();
  await page.screenshot({ path: path.join(previewDirectory, "qualification-admin.png"), fullPage: true, animations: "disabled" });
});
