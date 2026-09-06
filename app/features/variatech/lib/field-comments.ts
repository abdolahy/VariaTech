export const FIELD_COMMENT_GROUPS = {
  need: [
    ["site", "Site"], ["entity", "Entité"], ["workshop", "Atelier"], ["unit", "Unité"],
    ["requesterName", "Nom du demandeur"], ["requesterRole", "Fonction"], ["email", "Email professionnel"],
    ["phone", "Téléphone"], ["equipmentTag", "Tag équipement"], ["equipmentName", "Désignation"],
    ["application", "Application"], ["needType", "Nature du besoin"],
  ],
  motor: [
    ["motorPowerKw", "Puissance moteur"], ["nominalVoltageV", "Tension nominale"], ["nominalCurrentA", "Courant nominal"],
    ["frequencyHz", "Fréquence"], ["speedRpm", "Vitesse nominale"], ["motorCount", "Nombre de moteurs"],
    ["motorType", "Type de moteur"], ["nameplatePhoto", "Photo de la plaque"],
  ],
  vfd: [
    ["supplyVoltageV", "Tension d’alimentation"], ["outputVoltageV", "Tension de sortie"], ["requiredCurrentA", "Courant requis"],
    ["minOutputFrequencyHz", "Fréquence minimale"], ["maxOutputFrequencyHz", "Fréquence maximale"], ["overloadPercent", "Surcharge requise"],
    ["network", "Réseau"], ["neutralSystem", "Régime de neutre"], ["motorCableLengthM", "Longueur câble moteur"],
    ["vfdOptions", "Équipements et filtres"],
  ],
  command: [
    ["controlMode", "Mode de commande"], ["commandLocation", "Commande locale ou distante"], ["protocol", "Protocole"],
    ["dcsController", "DCS ou automate associé"], ["commandSignals", "Signaux et retours"],
  ],
  installation: [
    ["installation", "Type d’installation"], ["ambientTemperatureC", "Température ambiante"], ["altitudeM", "Altitude"],
    ["ambientHumidityPercent", "Humidité ambiante"], ["ipRating", "Indice de protection"], ["availableDimensions", "Dimensions disponibles"],
    ["quantity", "Quantité demandée"], ["criticality", "Criticité"], ["desiredDate", "Date souhaitée"],
    ["equipmentState", "État de l’équipement"], ["installationServices", "Contraintes et services"],
    ["supportingDocuments", "Documents complémentaires"], ["comments", "Commentaires complémentaires"],
  ],
} as const;

export const FIELD_COMMENT_LABELS = Object.fromEntries(
  Object.values(FIELD_COMMENT_GROUPS).flat().map(([key, label]) => [key, label]),
) as Record<string, string>;
