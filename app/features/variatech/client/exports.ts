import type { SheetData } from "write-excel-file/browser";
import type { CatalogueItem, VfdRequest } from "../../../../lib/types";
import { safeSpreadsheetValue, type ConsolidatedRequirement } from "../lib/consolidation";
import { formatDate, formatNumber, statusShort } from "../lib/format";

const exportColumns = [
  ["Référence", (item: VfdRequest) => item.reference],
  ["Entité", (item: VfdRequest) => item.entity],
  ["Tag équipement", (item: VfdRequest) => item.equipmentTag],
  ["Désignation", (item: VfdRequest) => item.equipmentName],
  ["Application", (item: VfdRequest) => item.application],
  ["Nature du besoin", (item: VfdRequest) => item.needType],
  ["Puissance moteur (kW)", (item: VfdRequest) => item.motorPowerKw],
  ["Tension nominale (V)", (item: VfdRequest) => item.nominalVoltageV],
  ["Courant nominal (A)", (item: VfdRequest) => item.nominalCurrentA],
  ["Quantité", (item: VfdRequest) => item.quantity],
  ["Criticité", (item: VfdRequest) => item.criticality],
  ["Date souhaitée", (item: VfdRequest) => item.desiredDate],
  ["Statut", (item: VfdRequest) => item.status],
] as const;

export async function exportRequestsExcel(requests: VfdRequest[], filename: string) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const header = exportColumns.map(([label]) => ({
    value: label,
    fontWeight: "bold" as const,
    textColor: "#FFFFFF",
    backgroundColor: "#0F5749",
    alignVertical: "center" as const,
    wrap: true,
    height: 34,
  }));
  const rows = requests.map((item, rowIndex) => exportColumns.map(([, value]) => ({
    value: safeSpreadsheetValue(value(item)),
    backgroundColor: rowIndex % 2 ? "#F2F6F4" : "#FFFFFF",
    borderColor: "#DCE5E1",
    borderStyle: "thin" as const,
    alignVertical: "center" as const,
    wrap: true,
  })));
  const sheetData: SheetData = [header, ...rows];
  const workbook = writeXlsxFile(sheetData, {
    sheet: "Demandes VFD",
    stickyRowsCount: 1,
    showGridLines: false,
    columns: exportColumns.map(([label]) => ({ width: Math.min(28, Math.max(14, label.length + 3)) })),
  });
  await workbook.toFile(filename);
}

export async function exportRequestsPdf(requests: VfdRequest[], filename: string, title: string) {
  const { jsPDF } = await import("jspdf");
  const document = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = document.internal.pageSize.getWidth();
  const pageHeight = document.internal.pageSize.getHeight();
  const widths = [30, 45, 32, 29, 25, 25, 18, 27, 30];
  const headers = ["Référence", "Entité", "Équipement", "Application", "Puissance", "Tension", "Qté", "Échéance", "Statut"];
  const left = 12;
  let page = 1;
  let y = 0;

  function drawHeader() {
    document.setFillColor(15, 87, 73);
    document.rect(0, 0, pageWidth, 11, "F");
    document.setTextColor(255, 255, 255);
    document.setFont("helvetica", "bold");
    document.setFontSize(10);
    document.text("VARIATECH  /  VARIA DRIVE", left, 7.3);
    document.setTextColor(24, 39, 35);
    document.setFontSize(17);
    document.text(title, left, 22);
    document.setFont("helvetica", "normal");
    document.setTextColor(95, 111, 106);
    document.setFontSize(8);
    document.text(`Édité le ${new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date())} · ${requests.length} demande(s)`, left, 28);
    document.text(`Page ${page}`, pageWidth - 12, 28, { align: "right" });
    y = 34;
  }

  function drawTableHeader() {
    const totalWidth = widths.reduce((sum, width) => sum + width, 0);
    document.setFillColor(229, 238, 234);
    document.rect(left, y, totalWidth, 9, "F");
    document.setTextColor(38, 68, 60);
    document.setFont("helvetica", "bold");
    document.setFontSize(7);
    let x = left;
    headers.forEach((header, index) => {
      document.text(header, x + 2, y + 5.7, { maxWidth: widths[index] - 4 });
      x += widths[index];
    });
    y += 9;
  }

  drawHeader();
  drawTableHeader();
  requests.forEach((item, index) => {
    if (y + 10 > pageHeight - 12) {
      document.addPage();
      page += 1;
      drawHeader();
      drawTableHeader();
    }
    if (index % 2) {
      document.setFillColor(247, 249, 248);
      document.rect(left, y, widths.reduce((sum, width) => sum + width, 0), 10, "F");
    }
    const values = [
      item.reference,
      item.entity.replace("OCP — ", ""),
      item.equipmentTag,
      item.application,
      `${formatNumber(item.motorPowerKw, 1)} kW`,
      `${formatNumber(item.nominalVoltageV)} V`,
      String(item.quantity),
      formatDate(item.desiredDate),
      statusShort[item.status],
    ];
    document.setFont("helvetica", "normal");
    document.setTextColor(38, 49, 46);
    document.setFontSize(7);
    let x = left;
    values.forEach((value, columnIndex) => {
      const clipped = document.splitTextToSize(value, widths[columnIndex] - 4)[0] ?? "";
      document.text(clipped, x + 2, y + 6.2);
      x += widths[columnIndex];
    });
    document.setDrawColor(225, 232, 229);
    document.line(left, y + 10, pageWidth - 12, y + 10);
    y += 10;
  });
  document.save(filename);
}

export async function exportConsolidationExcel(rows: ConsolidatedRequirement[], requests: VfdRequest[], filename: string) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const columns = [
    "Puissance (kW)",
    "Tension (V)",
    "Application",
    "Demandes",
    "Quantité totale",
    "Puissance cumulée (kW)",
    "Première échéance",
    "Entités",
  ];
  const header = columns.map((label) => ({
    value: label,
    fontWeight: "bold" as const,
    textColor: "#FFFFFF",
    backgroundColor: "#0F5749",
    alignVertical: "center" as const,
    wrap: true,
    height: 34,
  }));
  const body = rows.map((row, rowIndex) => [
    row.powerKw,
    row.voltageV,
    row.application,
    row.requestCount,
    row.quantity,
    row.totalPowerKw,
    row.earliestDesiredDate,
    row.entities.join(", "),
  ].map((value) => ({
    value: safeSpreadsheetValue(value),
    backgroundColor: rowIndex % 2 ? "#F2F6F4" : "#FFFFFF",
    borderColor: "#DCE5E1",
    borderStyle: "thin" as const,
    alignVertical: "center" as const,
    wrap: true,
  })));

  const specificationColumns: Array<[string, (request: VfdRequest) => string | number]> = [
    ["Référence demande", (request) => request.reference],
    ["Entité", (request) => request.entity],
    ["Site", (request) => request.site],
    ["Atelier", (request) => request.workshop],
    ["Unité", (request) => request.unit],
    ["Tag équipement", (request) => request.equipmentTag],
    ["Désignation", (request) => request.equipmentName],
    ["Application", (request) => request.application],
    ["Nature du besoin", (request) => request.needType],
    ["Puissance moteur (kW)", (request) => request.motorPowerKw],
    ["Tension nominale (V)", (request) => request.nominalVoltageV],
    ["Courant nominal (A)", (request) => request.nominalCurrentA],
    ["Fréquence moteur (Hz)", (request) => request.frequencyHz],
    ["Vitesse nominale (tr/min)", (request) => request.speedRpm],
    ["Type moteur", (request) => request.motorType],
    ["Nombre de moteurs", (request) => request.motorCount],
    ["Tension alimentation (V)", (request) => request.supplyVoltageV],
    ["Tension sortie (V)", (request) => request.outputVoltageV],
    ["Courant VFD requis (A)", (request) => request.requiredCurrentA],
    ["Fréquence min. (Hz)", (request) => request.minOutputFrequencyHz],
    ["Fréquence max. (Hz)", (request) => request.maxOutputFrequencyHz],
    ["Réseau", (request) => request.network],
    ["Surcharge requise (%)", (request) => request.overloadPercent],
    ["Régime de neutre", (request) => request.neutralSystem ?? ""],
    ["Longueur câble moteur (m)", (request) => request.motorCableLengthM ?? ""],
    ["Mode de commande", (request) => request.controlMode],
    ["Commande", (request) => request.commandLocation],
    ["Protocole", (request) => request.protocol],
    ["DCS / automate", (request) => request.dcsController ?? ""],
    ["Installation", (request) => request.installation],
    ["Température (°C)", (request) => request.ambientTemperatureC],
    ["Altitude (m)", (request) => request.altitudeM],
    ["Humidité (%)", (request) => request.ambientHumidityPercent ?? ""],
    ["Indice IP", (request) => request.ipRating],
    ["Dimensions disponibles", (request) => request.availableDimensions ?? ""],
    ["Quantité", (request) => request.quantity],
    ["Criticité", (request) => request.criticality],
    ["Date souhaitée", (request) => request.desiredDate],
    ["État équipement", (request) => request.equipmentState ?? ""],
    ["Arrêt possible", (request) => request.shutdownPossible ? "Oui" : "Non"],
    ["Mise en service", (request) => request.commissioning ? "Oui" : "Non"],
    ["Formation", (request) => request.training ? "Oui" : "Non"],
    ["Pièces de rechange", (request) => request.spareParts ? "Oui" : "Non"],
    ["Options et contraintes", (request) => request.options.join(", ")],
    ["Commentaire — besoin", (request) => request.needComment ?? ""],
    ["Commentaire — moteur", (request) => request.motorComment ?? ""],
    ["Commentaire — VFD", (request) => request.vfdComment ?? ""],
    ["Commentaire — commande", (request) => request.commandComment ?? ""],
    ["Commentaire — installation", (request) => request.installationComment ?? ""],
    ["Commentaire général", (request) => request.comments],
    ["Solution VARIATECH", (request) => request.assignedProduct ?? "À définir"],
    ["Statut", (request) => statusShort[request.status]],
  ];
  const specificationHeader = specificationColumns.map(([label]) => ({
    value: label,
    fontWeight: "bold" as const,
    textColor: "#FFFFFF",
    backgroundColor: "#0F5749",
    alignVertical: "center" as const,
    wrap: true,
    height: 40,
  }));
  const specificationRows = requests.map((request, rowIndex) => specificationColumns.map(([, value]) => ({
    value: safeSpreadsheetValue(value(request)),
    backgroundColor: rowIndex % 2 ? "#F2F6F4" : "#FFFFFF",
    borderColor: "#DCE5E1",
    borderStyle: "thin" as const,
    alignVertical: "center" as const,
    wrap: true,
  })));

  await writeXlsxFile([
    {
      data: [header, ...body] as SheetData,
      sheet: "Consolidation VFD",
      stickyRowsCount: 1,
      showGridLines: false,
      columns: [{ width: 17 }, { width: 14 }, { width: 22 }, { width: 12 }, { width: 16 }, { width: 24 }, { width: 20 }, { width: 30 }],
    },
    {
      data: [specificationHeader, ...specificationRows] as SheetData,
      sheet: "Spécifications",
      stickyRowsCount: 1,
      showGridLines: false,
      columns: specificationColumns.map(([label]) => ({ width: Math.min(32, Math.max(14, label.length + 3)) })),
    },
  ]).toFile(filename);
}

export async function exportConsolidationPdf(rows: ConsolidatedRequirement[], requests: VfdRequest[], filename: string) {
  const { jsPDF } = await import("jspdf");
  const document = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = document.internal.pageSize.getWidth();
  const pageHeight = document.internal.pageSize.getHeight();
  const left = 12;
  const widths = [25, 23, 38, 20, 23, 34, 31, 75];
  const headers = ["Puissance", "Tension", "Application", "Demandes", "Quantité", "Puiss. cumulée", "1re échéance", "Entités"];
  let page = 1;
  let y = 0;

  function drawPageHeader() {
    document.setFillColor(15, 87, 73);
    document.rect(0, 0, pageWidth, 11, "F");
    document.setTextColor(255, 255, 255);
    document.setFont("helvetica", "bold");
    document.setFontSize(10);
    document.text("VARIATECH  /  VARIA DRIVE", left, 7.3);
    document.setTextColor(24, 39, 35);
    document.setFontSize(17);
    document.text("Consolidation des besoins VFD", left, 22);
    document.setFont("helvetica", "normal");
    document.setTextColor(95, 111, 106);
    document.setFontSize(8);
    const units = rows.reduce((sum, row) => sum + row.quantity, 0);
    document.text(`Édité le ${new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date())} · ${rows.length} ligne(s) · ${units} unité(s)`, left, 28);
    document.text(`Page ${page}`, pageWidth - 12, 28, { align: "right" });
    y = 34;
  }

  function drawTableHeader() {
    document.setFillColor(229, 238, 234);
    document.rect(left, y, widths.reduce((sum, width) => sum + width, 0), 9, "F");
    document.setTextColor(38, 68, 60);
    document.setFont("helvetica", "bold");
    document.setFontSize(7);
    let x = left;
    headers.forEach((header, index) => {
      document.text(header, x + 2, y + 5.7, { maxWidth: widths[index] - 4 });
      x += widths[index];
    });
    y += 9;
  }

  drawPageHeader();
  drawTableHeader();
  rows.forEach((row, index) => {
    if (y + 10 > pageHeight - 12) {
      document.addPage();
      page += 1;
      drawPageHeader();
      drawTableHeader();
    }
    if (index % 2) {
      document.setFillColor(247, 249, 248);
      document.rect(left, y, widths.reduce((sum, width) => sum + width, 0), 10, "F");
    }
    const values = [
      `${formatNumber(row.powerKw, 1)} kW`,
      `${formatNumber(row.voltageV)} V`,
      row.application,
      String(row.requestCount),
      String(row.quantity),
      `${formatNumber(row.totalPowerKw, 1)} kW`,
      formatDate(row.earliestDesiredDate),
      row.entities.join(", "),
    ];
    document.setFont("helvetica", "normal");
    document.setTextColor(38, 49, 46);
    document.setFontSize(7);
    let x = left;
    values.forEach((value, columnIndex) => {
      document.text(document.splitTextToSize(value, widths[columnIndex] - 4)[0] ?? "", x + 2, y + 6.2);
      x += widths[columnIndex];
    });
    document.setDrawColor(225, 232, 229);
    document.line(left, y + 10, pageWidth - 12, y + 10);
    y += 10;
  });

  requests.forEach((request, requestIndex) => {
    document.addPage();
    page += 1;
    document.setFillColor(15, 87, 73);
    document.rect(0, 0, pageWidth, 11, "F");
    document.setTextColor(255, 255, 255);
    document.setFont("helvetica", "bold");
    document.setFontSize(10);
    document.text("VARIATECH  /  DOSSIER DE SPÉCIFICATIONS VFD", left, 7.3);
    document.setTextColor(24, 39, 35);
    document.setFontSize(16);
    document.text(`${request.reference} - ${request.equipmentTag}`, left, 22);
    document.setFont("helvetica", "normal");
    document.setTextColor(95, 111, 106);
    document.setFontSize(8);
    document.text(`${requestIndex + 1}/${requests.length} · ${request.entity} · ${statusShort[request.status]}`, left, 28);
    document.text(`Page ${page}`, pageWidth - 12, 28, { align: "right" });

    const yn = (value?: boolean) => value ? "Oui" : "Non";
    const sections: Array<[string, string]> = [
      ["Besoin", `${request.equipmentName} · ${request.application} · ${request.needType} · ${request.workshop}${request.unit ? ` / ${request.unit}` : ""}`],
      ["Moteur", `${formatNumber(request.motorPowerKw, 2)} kW · ${formatNumber(request.nominalVoltageV)} V · ${formatNumber(request.nominalCurrentA, 2)} A · ${formatNumber(request.frequencyHz, 1)} Hz · ${formatNumber(request.speedRpm)} tr/min · ${request.motorType} · ${request.motorCount} moteur(s)`],
      ["Spécifications VFD", `Alimentation ${formatNumber(request.supplyVoltageV)} V · Sortie ${formatNumber(request.outputVoltageV)} V · Courant requis ${formatNumber(request.requiredCurrentA, 2)} A · Plage ${formatNumber(request.minOutputFrequencyHz, 1)}-${formatNumber(request.maxOutputFrequencyHz, 1)} Hz · ${request.network} · Surcharge ${formatNumber(request.overloadPercent)} % · Neutre ${request.neutralSystem || "non renseigné"} · Câble ${formatNumber(request.motorCableLengthM ?? 0, 1)} m`],
      ["Commande et communication", `${request.controlMode} · Commande ${request.commandLocation.toLowerCase()} · ${request.protocol} · DCS/automate : ${request.dcsController || "non renseigné"}`],
      ["Installation", `${request.installation} · ${formatNumber(request.ambientTemperatureC, 1)} °C · ${formatNumber(request.altitudeM)} m · Humidité ${formatNumber(request.ambientHumidityPercent ?? 0)} % · ${request.ipRating} · Dimensions : ${request.availableDimensions || "non renseignées"}`],
      ["Exploitation", `Quantité ${request.quantity} · Criticité ${request.criticality} · Échéance ${formatDate(request.desiredDate)} · Équipement ${request.equipmentState || "non renseigné"} · Arrêt possible ${yn(request.shutdownPossible)} · Mise en service ${yn(request.commissioning)} · Formation ${yn(request.training)} · Pièces de rechange ${yn(request.spareParts)}`],
      ["Options et contraintes", request.options.join(", ") || "Aucune option déclarée"],
      ["Solution VARIATECH", request.assignedProduct || "À définir après qualification technique"],
      ["Commentaires par étape", [request.needComment, request.motorComment, request.vfdComment, request.commandComment, request.installationComment].filter(Boolean).join(" · ") || "Aucun commentaire d’étape"],
      ["Commentaire général", request.comments || "Aucun commentaire complémentaire"],
    ];
    let detailY = 36;
    sections.forEach(([label, value], sectionIndex) => {
      const lines = document.splitTextToSize(value, 247);
      const height = Math.max(15, 10 + lines.length * 4);
      if (sectionIndex % 2 === 0) {
        document.setFillColor(247, 249, 248);
        document.roundedRect(left, detailY, pageWidth - 24, height, 1.5, 1.5, "F");
      }
      document.setFont("helvetica", "bold");
      document.setTextColor(15, 87, 73);
      document.setFontSize(7.5);
      document.text(label.toUpperCase(), left + 3, detailY + 5);
      document.setFont("helvetica", "normal");
      document.setTextColor(38, 49, 46);
      document.setFontSize(8);
      document.text(lines, left + 3, detailY + 10);
      detailY += height + 2;
    });
  });
  document.save(filename);
}

export async function exportRequestPdf(item: VfdRequest) {
  const { jsPDF } = await import("jspdf");
  const document = new jsPDF({ unit: "mm", format: "a4" });
  const yn = (value?: boolean) => value ? "Oui" : "Non";
  const sections: Array<[string, Array<[string, string]>]> = [
    ["Identification du besoin", [
      ["Référence", item.reference],
      ["Site", item.site],
      ["Entité", item.entity],
      ["Atelier / unité", [item.workshop, item.unit].filter(Boolean).join(" / ") || "Non renseigné"],
      ["Demandeur", `${item.requesterName}${item.requesterRole ? ` — ${item.requesterRole}` : ""}`],
      ["Email / téléphone", `${item.email}${item.phone ? ` / ${item.phone}` : ""}`],
      ["Équipement", `${item.equipmentTag} — ${item.equipmentName}`],
      ["Application", item.application],
      ["Nature du besoin", item.needType],
      ["Commentaire de l’étape", item.needComment || "Aucun commentaire"],
    ]],
    ["Caractéristiques du moteur", [
      ["Puissance", `${formatNumber(item.motorPowerKw, 2)} kW`],
      ["Tension nominale", `${item.nominalVoltageV} V`],
      ["Courant nominal", `${item.nominalCurrentA} A`],
      ["Fréquence / vitesse", `${item.frequencyHz} Hz / ${item.speedRpm} tr/min`],
      ["Type de moteur", item.motorType],
      ["Nombre de moteurs", String(item.motorCount)],
      ["Commentaire de l’étape", item.motorComment || "Aucun commentaire"],
    ]],
    ["Spécifications électriques VFD", [
      ["Alimentation / sortie", `${item.supplyVoltageV} V / ${item.outputVoltageV} V`],
      ["Courant requis", `${item.requiredCurrentA} A`],
      ["Plage de fréquence", `${item.minOutputFrequencyHz}–${item.maxOutputFrequencyHz} Hz`],
      ["Réseau", item.network],
      ["Surcharge requise", `${item.overloadPercent} %`],
      ["Régime de neutre", item.neutralSystem || "Non renseigné"],
      ["Longueur câble moteur", `${formatNumber(item.motorCableLengthM ?? 0, 1)} m`],
      ["Options / filtres", item.options.join(", ") || "Aucun"],
      ["Commentaire de l’étape", item.vfdComment || "Aucun commentaire"],
    ]],
    ["Commande et communication", [
      ["Mode de commande", item.controlMode],
      ["Commande", item.commandLocation],
      ["Protocole", item.protocol],
      ["DCS / automate", item.dcsController || "Non renseigné"],
      ["Commentaire de l’étape", item.commandComment || "Aucun commentaire"],
    ]],
    ["Installation et exploitation", [
      ["Installation", item.installation],
      ["Température", `${item.ambientTemperatureC} °C`],
      ["Altitude", `${item.altitudeM} m`],
      ["Humidité", `${item.ambientHumidityPercent ?? 0} %`],
      ["Indice IP", item.ipRating],
      ["Dimensions disponibles", item.availableDimensions || "Non renseigné"],
      ["Quantité", String(item.quantity)],
      ["Criticité", item.criticality],
      ["Date souhaitée", formatDate(item.desiredDate)],
      ["État équipement", item.equipmentState || "Non renseigné"],
      ["Arrêt possible", yn(item.shutdownPossible)],
      ["Schémas disponibles", yn(item.electricalDiagrams)],
      ["Mise en service", yn(item.commissioning)],
      ["Formation", yn(item.training)],
      ["Pièces de rechange", yn(item.spareParts)],
      ["Commentaire de l’étape", item.installationComment || "Aucun commentaire"],
      ["Commentaire général", item.comments || "Aucun commentaire"],
      ["Statut", item.status],
    ]],
  ];
  document.setFillColor(15, 87, 73);
  document.rect(0, 0, 210, 15, "F");
  document.setTextColor(255, 255, 255);
  document.setFont("helvetica", "bold");
  document.setFontSize(11);
  document.text("VARIATECH  /  FICHE DE DEMANDE VFD", 15, 9.5);
  document.setTextColor(21, 38, 33);
  document.setFontSize(21);
  document.text(item.reference, 15, 29);
  document.setFont("helvetica", "normal");
  document.setTextColor(95, 111, 106);
  document.setFontSize(9);
  document.text(`${item.equipmentTag} · ${item.equipmentName}`, 15, 35);
  let y = 44;
  sections.forEach(([title, values]) => {
    if (y + values.length * 9 + 14 > 282) {
      document.addPage();
      y = 18;
    }
    document.setFillColor(234, 242, 239);
    document.rect(15, y, 180, 8, "F");
    document.setFont("helvetica", "bold");
    document.setTextColor(15, 87, 73);
    document.setFontSize(9);
    document.text(title.toUpperCase(), 18, y + 5.3);
    y += 11;
    values.forEach(([label, value]) => {
      document.setFont("helvetica", "normal");
      document.setTextColor(101, 116, 111);
      document.setFontSize(8);
      document.text(label, 18, y);
      document.setFont("helvetica", "bold");
      document.setTextColor(32, 48, 43);
      const rendered = document.splitTextToSize(value, 115)[0] ?? "—";
      document.text(rendered, 72, y);
      y += 8;
    });
    y += 3;
  });
  document.save(`${item.reference}-fiche-technique.pdf`);
}

export async function exportProductPdf(item: CatalogueItem, admin: boolean) {
  const { jsPDF } = await import("jspdf");
  const document = new jsPDF({ unit: "mm", format: "a4" });
  document.setFillColor(8, 48, 41);
  document.rect(0, 0, 210, 42, "F");
  document.setTextColor(255, 255, 255);
  document.setFont("helvetica", "bold");
  document.setFontSize(10);
  document.text("VARIATECH  /  VARIA DRIVE", 16, 11);
  document.setFontSize(24);
  document.text(item.reference, 16, 27);
  document.setFont("helvetica", "normal");
  document.setFontSize(10);
  document.text(item.name, 16, 35);
  const values: Array<[string, string]> = [
    ["Puissance nominale", `${item.powerKw} kW`], ["Tension", `${item.voltageV} V`], ["Courant", `${item.currentA} A`],
    ["Surcharge", `${item.overloadPercent} %`], ["Indice de protection", item.ipRating], ["Statut", item.status],
    ["Protocoles", item.protocols.join(", ")], ["Applications", item.applications.join(", ")], ["Options", item.options.join(", ")],
  ];
  if (admin) {
    values.push(
      ["Référence partenaire — interne", item.partnerReference ?? "À définir"],
      ["Modèle équivalent — interne", item.partnerModel ?? "À définir"],
      ["Délai fournisseur — interne", item.supplierLeadTime ?? "À confirmer"],
      ["Intégration — interne", item.integrationLevel ?? "À définir"],
    );
  }
  let y = 57;
  values.forEach(([label, value], index) => {
    if (index % 2 === 0) {
      document.setFillColor(246, 248, 247);
      document.rect(16, y - 5, 178, 11, "F");
    }
    document.setTextColor(96, 112, 107);
    document.setFont("helvetica", "normal");
    document.setFontSize(8.5);
    document.text(label, 19, y + 1);
    document.setTextColor(27, 45, 39);
    document.setFont("helvetica", "bold");
    document.text(document.splitTextToSize(value, 95)[0] ?? "—", 95, y + 1);
    y += 11;
  });
  document.setFont("helvetica", "normal");
  document.setTextColor(105, 118, 114);
  document.setFontSize(8);
  document.text("Document généré depuis le référentiel VARIA Drive.", 16, 287);
  document.save(`${item.reference}-fiche-produit.pdf`);
}
