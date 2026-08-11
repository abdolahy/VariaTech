import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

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
  await checkbox.locator("..").click();
  await expect(checkbox).toBeChecked();
}

async function openEntityPortal(page: Page) {
  await page.goto("/");
  await expect(page.getByText("Session sécurisée")).toBeVisible();
  const switchToEntity = page.getByRole("button", { name: "Test : ouvrir entité" });
  if (await switchToEntity.isVisible()) await switchToEntity.click();
  await expect(page.getByText("PORTAIL ENTITÉ", { exact: true })).toBeVisible();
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
  await dialog.getByRole("button", { name: "Continuer" }).click();

  await dialog.getByLabel("Puissance moteur *").fill(scenario.power);
  await dialog.getByLabel("Tension nominale *").fill(scenario.voltage);
  await dialog.getByLabel("Courant nominal *").fill(scenario.current);
  await dialog.getByLabel("Vitesse nominale").fill(scenario.speed);
  await dialog.locator('input[type="file"]').first().setInputFiles(platePath);
  await expect(dialog.getByText("og.png")).toBeVisible();
  await dialog.getByRole("button", { name: "Continuer" }).click();

  await dialog.getByLabel("Tension d’alimentation *").fill(scenario.voltage);
  await dialog.getByLabel("Tension de sortie").fill(scenario.voltage);
  await dialog.getByLabel("Courant requis *").fill(scenario.current);
  await dialog.getByLabel("Réseau", { exact: true }).fill(`${scenario.voltage} V`);
  await checkOption(page, "Filtre CEM");
  await dialog.getByRole("button", { name: "Continuer" }).click();

  await dialog.getByLabel("Protocole").selectOption({ label: scenario.protocol });
  await checkOption(page, "Marche / arrêt");
  await checkOption(page, "Retour vitesse");
  await dialog.getByRole("button", { name: "Continuer" }).click();

  await dialog.getByLabel("Quantité demandée *").fill(scenario.quantity);
  await dialog.getByLabel("Niveau de criticité").selectOption({ label: scenario.criticality });
  await dialog.getByLabel("Date souhaitée *").fill(desiredDate.toISOString().slice(0, 10));
  await checkOption(page, "Mise en service");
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

  await openEntityPortal(page);
  const createdFirst = await createDemand(page, first);

  await createdFirst.row.getByRole("button", { name: `Ouvrir ${createdFirst.reference}` }).click();
  let panel = page.getByRole("dialog", { name: createdFirst.reference });
  await expect(panel.getByText("75 kW", { exact: true })).toBeVisible();
  await panel.getByRole("button", { name: /Documents/ }).click();
  await expect(panel.getByText("og.png", { exact: true })).toBeVisible();
  await panel.getByLabel("Fermer").click();

  const createdSecond = await createDemand(page, second);
  await expect(createdSecond.row).toContainText("Soumise");

  await page.getByRole("button", { name: "Catalogue VFD" }).click();
  await page.getByRole("button", { name: "690 V" }).click();
  await expect(page.getByRole("button", { name: "Ouvrir la fiche VDX-690-090" })).toBeVisible();
  await page.getByRole("button", { name: "Ouvrir la fiche VDX-690-090" }).click();
  panel = page.getByRole("dialog", { name: "VDX-690-090" });
  await expect(panel.getByText("75 kW · 90 A")).toBeVisible();
  await expect(panel.getByText("Référence partenaire")).toHaveCount(0);
  await panel.getByLabel("Fermer").click();

  await page.getByRole("button", { name: "Test : ouvrir admin" }).click();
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
  await panel.getByRole("button", { name: "Valider les spécifications" }).click();
  await expect(panel.locator(".status")).toContainText("Validée");
  await panel.getByLabel("Fermer").click();

  await page.getByRole("button", { name: "Consolidation" }).click();
  await expect(page.getByText("Consolidation des besoins")).toBeVisible();
  await expect(page.getByText("75 kW", { exact: true }).first()).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("consolidation-vfd.csv");

  await page.getByRole("button", { name: "Test : ouvrir entité" }).click();
  await expect(page.getByText("PORTAIL ENTITÉ", { exact: true })).toBeVisible();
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
});
