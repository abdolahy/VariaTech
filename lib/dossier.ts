import { FIELD_COMMENT_LABELS } from "../app/features/variatech/lib/field-comments";
import type { VfdRequest } from "./types";


function line(label: string, value: string) {
  return `${label} : ${value || "Non renseigné"}`;
}

function yn(value?: boolean) {
  return value ? "Oui" : "Non";
}

export function formatRequestDossier(item: VfdRequest) {
  const comments = Object.entries(item.fieldComments ?? {})
    .filter(([, value]) => value.trim())
    .map(([key, value]) => `- ${FIELD_COMMENT_LABELS[key] ?? key} : ${value}`)
    .join("\n");
  return [
    `VARIA DRIVE — Dossier ${item.reference}`,
    `Statut : ${item.status}`,
    "",
    "Identification du besoin",
    line("Site", item.site),
    line("Entité", item.entity),
    line("Atelier", item.workshop),
    line("Unité", item.unit),
    line("Demandeur", `${item.requesterName}${item.requesterRole ? ` — ${item.requesterRole}` : ""}`),
    line("Email", item.email),
    line("Téléphone", item.phone),
    line("Tag équipement", item.equipmentTag),
    line("Désignation", item.equipmentName),
    line("Application", item.application),
    line("Nature du besoin", item.needType),
    line("Commentaire de l’étape", item.needComment ?? ""),
    "",
    "Moteur",
    line("Puissance", `${item.motorPowerKw} kW`),
    line("Tension nominale", `${item.nominalVoltageV} V`),
    line("Courant nominal", `${item.nominalCurrentA} A`),
    line("Fréquence", `${item.frequencyHz} Hz`),
    line("Vitesse", `${item.speedRpm} tr/min`),
    line("Type", item.motorType),
    line("Nombre de moteurs", String(item.motorCount)),
    line("Commentaire de l’étape", item.motorComment ?? ""),
    "",
    "Variateur",
    line("Alimentation / sortie", `${item.supplyVoltageV} V / ${item.outputVoltageV} V`),
    line("Courant requis", `${item.requiredCurrentA} A`),
    line("Plage de fréquence", `${item.minOutputFrequencyHz}–${item.maxOutputFrequencyHz} Hz`),
    line("Réseau", item.network),
    line("Surcharge", `${item.overloadPercent} %`),
    line("Neutre", item.neutralSystem ?? ""),
    line("Câble moteur", `${item.motorCableLengthM ?? 0} m`),
    line("Options", item.options.join(", ")),
    line("Commentaire de l’étape", item.vfdComment ?? ""),
    "",
    "Commande",
    line("Mode de commande", item.controlMode),
    line("Commande locale ou distante", item.commandLocation),
    line("Protocole", item.protocol),
    line("DCS / automate", item.dcsController ?? ""),
    line("Commentaire de l’étape", item.commandComment ?? ""),
    "",
    "Installation",
    line("Installation", item.installation),
    line("Température", `${item.ambientTemperatureC} °C`),
    line("Altitude", `${item.altitudeM} m`),
    line("Humidité", `${item.ambientHumidityPercent ?? 0} %`),
    line("IP", item.ipRating),
    line("Dimensions", item.availableDimensions ?? ""),
    line("Quantité", String(item.quantity)),
    line("Criticité", item.criticality),
    line("Date souhaitée", item.desiredDate),
    line("État équipement", item.equipmentState ?? ""),
    line("Arrêt possible", yn(item.shutdownPossible)),
    line("Mise en service", yn(item.commissioning)),
    line("Formation", yn(item.training)),
    line("Pièces de rechange", yn(item.spareParts)),
    line("Commentaire de l’étape", item.installationComment ?? ""),
    line("Commentaire général", item.comments),
    "",
    "Commentaires par champ",
    comments || "Aucun commentaire par champ",
    "",
    "Pièces jointes",
    item.attachments.length ? item.attachments.map((file) => `- ${file}`).join("\n") : "Aucune pièce jointe",
  ].join("\n");
}

export function consolidationCsv(requests: VfdRequest[]) {
  const header = [
    "Référence", "Entité", "Tag", "Désignation", "Application", "Puissance_kW",
    "Tension_V", "Quantité", "Criticité", "Échéance", "Statut", "Mode_commande", "Protocole",
  ];
  const rows = requests.map((item) => [
    item.reference, item.entity, item.equipmentTag, item.equipmentName, item.application,
    item.motorPowerKw, item.nominalVoltageV, item.quantity, item.criticality, item.desiredDate,
    item.status, item.controlMode, item.protocol,
  ].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(";"));
  return [header.join(";"), ...rows].join("\n");
}
