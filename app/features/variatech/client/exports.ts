import type { SheetData } from "write-excel-file/browser";
import type { CatalogueItem, VfdRequest } from "../../../../lib/types";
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
    value: value(item),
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
    ]],
    ["Caractéristiques du moteur", [
      ["Puissance", `${formatNumber(item.motorPowerKw, 2)} kW`],
      ["Tension nominale", `${item.nominalVoltageV} V`],
      ["Courant nominal", `${item.nominalCurrentA} A`],
      ["Fréquence / vitesse", `${item.frequencyHz} Hz / ${item.speedRpm} tr/min`],
      ["Type de moteur", item.motorType],
      ["Nombre de moteurs", String(item.motorCount)],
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
    ]],
    ["Commande et communication", [
      ["Mode de commande", item.controlMode],
      ["Commande", item.commandLocation],
      ["Protocole", item.protocol],
      ["DCS / automate", item.dcsController || "Non renseigné"],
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
      ["Commentaires", item.comments || "Aucun commentaire"],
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
