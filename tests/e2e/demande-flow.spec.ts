import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { adminPassword, SUPER_ADMIN_EMAIL, TEST_PASSWORD } from "./auth-helpers";

type DemandScenario = {
  tag: string;
  equipment: string;
  application: string;
  needType: string;
  power: string;
  voltage: string;
  current: string;
  speed: string;
  protocol: string;
  quantity: string;
  criticality: string;
};

const platePath = path.resolve("public/og.png");

async function checkOption(page: Page, name: string) {
  const dialog = page.getByRole("dialog", { name: "Demande de variateur de vitesse" });
  const checkbox = dialog.getByRole("checkbox", { name });
  await checkbox.check();
  await expect(checkbox).toBeChecked();
}

async function createDemand(page: Page, scenario: DemandScenario) {
  const desiredDate = new Date();
  desiredDate.setUTCFullYear(desiredDate.getUTCFullYear() + 1);
  await page.getByRole("button", { name: /Créer une demande|Nouvelle demande/ }).first().click();
  const dialog = page.getByRole("dialog", { name: "Demande de variateur de vitesse" });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel("Atelier").fill("Atelier essais VFD");
  await dialog.getByLabel("Unité").fill("Banc utilisateur");
  await dialog.getByLabel("Fonction").fill("Responsable maintenance");
  await dialog.getByLabel("Téléphone").fill("+212 600 000 000");
  await dialog.getByLabel("Tag équipement *").fill(scenario.tag);
  await dialog.getByLabel("Désignation *").fill(scenario.equipment);
  await dialog.getByLabel("Application *").selectOption({ label: scenario.application });
  await dialog.getByLabel("Nature du besoin *").selectOption({ label: scenario.needType });
  await dialog.getByLabel(/Commentaire — besoin/).fill("Besoin confirmé avec l’équipe d’exploitation.");
  await dialog.getByRole("button", { name: "Continuer" }).click();

  await dialog.getByLabel("Puissance moteur *").fill(scenario.power);
  await dialog.getByLabel("Tension nominale *").fill(scenario.voltage);
  await dialog.getByLabel("Courant nominal *").fill(scenario.current);
  await dialog.getByLabel("Vitesse nominale").fill(scenario.speed);
  await dialog.locator('input[type="file"]').first().setInputFiles(platePath);
  await expect(dialog.getByText("og.png")).toBeVisible();
  await dialog.getByLabel(/Commentaire — moteur/).fill("Plaque signalétique vérifiée sur le terrain.");
  await dialog.getByRole("button", { name: "Continuer" }).click();

  await dialog.getByLabel("Tension d’alimentation *").fill(scenario.voltage);
  await dialog.getByLabel("Tension de sortie").fill(scenario.voltage);
  await dialog.getByLabel("Courant requis *").fill(scenario.current);
  await dialog.getByLabel("Réseau", { exact: true }).fill(`${scenario.voltage} V`);
  await checkOption(page, "Filtre CEM");
  await dialog.getByLabel(/Commentaire — VFD/).fill("Conserver la sélectivité des protections existantes.");
  await dialog.getByRole("button", { name: "Continuer" }).click();

  await dialog.getByLabel("Protocole").selectOption({ label: scenario.protocol });
  await checkOption(page, "Marche / arrêt");
  await checkOption(page, "Retour vitesse");
  await dialog.getByLabel(/Commentaire — commande/).fill("Retour vitesse requis dans la supervision.");
  await dialog.getByRole("button", { name: "Continuer" }).click();

  await dialog.getByLabel("Quantité demandée *").fill(scenario.quantity);
  await dialog.getByLabel("Niveau de criticité").selectOption({ label: scenario.criticality });
  await dialog.getByLabel("Date souhaitée *").fill(desiredDate.toISOString().slice(0, 10));
  await checkOption(page, "Mise en service");
  await dialog.getByLabel(/Commentaire — installation/).fill("Accès coordonné pendant l’arrêt programmé.");
  await dialog.getByLabel("Commentaires complémentaires").fill("Demande de validation du parcours utilisateur complet.");
  await dialog.getByRole("button", { name: "Soumettre la demande" }).click();

  await expect(page.getByRole("status")).toContainText(/Demande VFD-\d{4}-\d+ soumise avec succès/);
  const row = page.locator("tbody tr").filter({ hasText: scenario.tag });
  await expect(row).toBeVisible();
  const reference = (await row.locator("td").first().locator("strong").textContent())?.trim();
  expect(reference).toMatch(/^VFD-\d{4}-\d+$/);
  return { reference: reference as string, row };
}

test("parcours complet entité, qualification administrateur et retour utilisateur", async ({ page }) => {
  const suffix = Date.now().toString().slice(-7);
  const first: DemandScenario = {
    tag: `E2E-POMPE-${suffix}`,
    equipment: "Pompe de circulation — essai utilisateur",
    application: "Pompe",
    needType: "Nouveau VFD",
    power: "75",
    voltage: "690",
    current: "88.5",
    speed: "1485",
    protocol: "Profinet",
    quantity: "2",
    criticality: "Haute",
  };
  const second: DemandScenario = {
    tag: `E2E-VENT-${suffix}`,
    equipment: "Ventilateur extraction — essai utilisateur",
    application: "Ventilateur",
    needType: "Retrofit",
    power: "5.5",
    voltage: "400",
    current: "12.4",
    speed: "1470",
    protocol: "Modbus TCP",
    quantity: "3",
    criticality: "Moyenne",
  };

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Le bon variateur/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /VARIATECH Solutions/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Explorer les solutions/ }).first()).toHaveAttribute("href", "/catalogue");
  await expect(page.getByRole("link", { name: /Créer un compte/ }).first()).toHaveAttribute("href", "/signup");
  await expect(page.getByRole("link", { name: /Se connecter/ }).first()).toHaveAttribute("href", "/login");

  await page.goto("/signup");
  await expect(page.getByRole("heading", { name: "Créer votre compte" })).toBeVisible();
  await page.getByLabel("Nom complet").fill("QA Maintenance");
  const entityEmail = `qa.maintenance.${suffix}@ocpgroup.ma`;
  await page.getByLabel("Email professionnel").fill(entityEmail);
  await page.getByLabel("Entité").fill("OCP — QA");
  await page.getByLabel("Fonction").fill("Validation plateforme");
  await page.getByLabel("Mot de passe", { exact: true }).fill(TEST_PASSWORD);
  await page.getByLabel("Confirmer le mot de passe").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: /Créer mon compte/ }).click();
  await expect(page.getByRole("complementary").getByText("PORTAIL ENTITÉ", { exact: true })).toBeVisible();

  const createdFirst = await createDemand(page, first);

  await createdFirst.row.getByRole("button", { name: `Ouvrir ${createdFirst.reference}` }).click();
  let panel = page.getByRole("dialog", { name: createdFirst.reference });
  await expect(panel.getByText("75 kW", { exact: true })).toBeVisible();
  await expect(panel.getByText("Besoin confirmé avec l’équipe d’exploitation.", { exact: true })).toBeVisible();
  await panel.getByRole("button", { name: /Documents/ }).click();
  await expect(panel.getByText("og.png", { exact: true })).toBeVisible();
  const attachmentDownloadPromise = page.waitForEvent("download");
  await panel.getByRole("link", { name: "Télécharger" }).click();
  const attachmentDownload = await attachmentDownloadPromise;
  expect(attachmentDownload.suggestedFilename()).toBe("og.png");
  const requestPdfPromise = page.waitForEvent("download");
  await panel.getByRole("button", { name: /Télécharger la fiche/ }).click();
  const requestPdf = await requestPdfPromise;
  expect(requestPdf.suggestedFilename()).toBe(`${createdFirst.reference}-fiche-technique.pdf`);
  expect((await readFile(await requestPdf.path())).subarray(0, 5).toString()).toBe("%PDF-");
  await panel.getByLabel("Fermer").click();

  const createdSecond = await createDemand(page, second);
  await expect(createdSecond.row).toContainText("Soumise");

  await page.getByRole("button", { name: "Solutions VARIATECH" }).click();
  await page.getByRole("button", { name: "690 V" }).click();
  await expect(page.getByRole("button", { name: "Ouvrir la fiche VDX-690-090" })).toBeVisible();
  await page.getByRole("button", { name: "Ouvrir la fiche VDX-690-090" }).click();
  panel = page.getByRole("dialog", { name: "VDX-690-090" });
  await expect(panel.getByText("75 kW · 90 A")).toBeVisible();
  await expect(panel.getByText("Référence partenaire")).toHaveCount(0);
  const productPdfPromise = page.waitForEvent("download");
  await panel.getByRole("button", { name: "Télécharger", exact: true }).click();
  const productPdf = await productPdfPromise;
  expect(productPdf.suggestedFilename()).toBe("VDX-690-090-fiche-produit.pdf");
  expect((await readFile(await productPdf.path())).subarray(0, 5).toString()).toBe("%PDF-");
  await panel.getByLabel("Fermer").click();

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Accès administrateur" })).toBeVisible();
  await page.getByLabel("Adresse administrateur").fill(SUPER_ADMIN_EMAIL);
  await page.getByLabel("Mot de passe").fill(adminPassword());
  await page.getByRole("button", { name: "Accéder à l’administration" }).click();
  await expect(page.getByText("CENTRE DE PILOTAGE")).toBeVisible();
  await page.getByRole("button", { name: "Qualification" }).click();
  await page.getByPlaceholder("Rechercher une référence, un tag, une entité…").fill(first.tag);
  const adminRow = page.locator("tbody tr").filter({ hasText: first.tag });
  await expect(adminRow).toBeVisible();
  await adminRow.getByRole("button", { name: `Ouvrir ${createdFirst.reference}` }).click();

  panel = page.getByRole("dialog", { name: createdFirst.reference });
  await expect(panel.getByText("Données partenaire industriel")).toBeVisible();
  await panel.getByLabel("Solution VARIATECH").selectOption("VDX-690-090");
  await expect(page.getByRole("status")).toContainText(/mise à jour/i);
  await expect(panel.getByLabel("Solution VARIATECH")).toBeEnabled();
  await panel.getByLabel("Traitement de la demande").selectOption("Validée");
  await expect(panel.locator(".status")).toContainText("Validée");
  await panel.getByLabel("Fermer").click();

  await page.getByRole("button", { name: "Consolidation" }).click();
  await expect(page.getByText("Consolidation des besoins")).toBeVisible();
  await expect(page.getByText("75 kW", { exact: true }).first()).toBeVisible();
  const excelPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter Excel" }).click();
  const excel = await excelPromise;
  expect(excel.suggestedFilename()).toBe("consolidation-vfd.xlsx");
  await excel.saveAs("/private/tmp/variatech-consolidation-qa.xlsx");
  expect((await readFile(await excel.path())).subarray(0, 2).toString()).toBe("PK");
  const pdfPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter PDF" }).click();
  const pdf = await pdfPromise;
  expect(pdf.suggestedFilename()).toBe("consolidation-vfd.pdf");
  await pdf.saveAs("/private/tmp/variatech-consolidation-qa.pdf");
  expect((await readFile(await pdf.path())).subarray(0, 5).toString()).toBe("%PDF-");

  await page.goto("/login");
  await page.getByLabel("Adresse professionnelle").fill(entityEmail);
  await page.getByLabel("Mot de passe").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByRole("complementary").getByText("PORTAIL ENTITÉ", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mes demandes" }).click();
  await page.getByPlaceholder("Rechercher une référence, un tag, une entité…").fill(first.tag);
  await expect(page.locator("tbody tr").filter({ hasText: first.tag })).toContainText("Validée");
  await expect(page.getByText("Référence partenaire")).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileNavigation = page.getByRole("navigation", { name: "Navigation mobile" });
  await expect(mobileNavigation).toBeVisible();
  await mobileNavigation.getByRole("button", { name: "Catalogue" }).click();
  await expect(page.getByText("Catalogue VFD dynamique")).toBeVisible();
  await page.getByRole("button", { name: "Nouvelle demande" }).click();
  await expect(page.getByRole("dialog", { name: "Demande de variateur de vitesse" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Demande de variateur de vitesse" })).toHaveCount(0);

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/portal");
  await page.getByRole("link", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Se connecter" })).toBeVisible();
  expect((await page.context().cookies()).find((cookie) => cookie.name === "varia_session")).toBeUndefined();
});
