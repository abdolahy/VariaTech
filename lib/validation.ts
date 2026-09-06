import { ApiError } from "./errors";
import { validatePasswordStrength } from "./passwords";
import type { NewVfdRequest, RequestStatus } from "./types";
import { CONTROL_MODES, REQUEST_STATUSES, formatControlModes, selectedControlModes } from "./types";

type UnknownRecord = Record<string, unknown>;

const applications = new Set(["Pompe", "Ventilateur", "Convoyeur", "Compresseur", "Agitateur", "Scraper", "Autre"]);
const needTypes = new Set(["Nouveau VFD", "Remplacement d’un VFD existant", "Retrofit", "Remplacement pour obsolescence", "Stock de sécurité", "Amélioration énergétique", "Autre"]);
const motorTypes = new Set(["Asynchrone", "Synchrone", "Moteur à aimants permanents", "Autre"]);
const controlModes = new Set<string>(CONTROL_MODES);
const commandLocations = new Set(["Locale", "Distante"]);
const protocols = new Set(["Modbus RTU", "Modbus TCP", "Profibus", "Profinet", "Ethernet/IP", "Autre"]);
const criticalities = new Set(["Faible", "Moyenne", "Haute", "Critique"]);
const equipmentStates = new Set(["En service", "À l’arrêt"]);
const installations = new Set(["Intérieure — armoire", "Intérieure — coffret", "Extérieure — armoire", "Extérieure — coffret"]);
const technicalOptions = new Set([
  "Transformateur", "Bypass", "Résistance de freinage", "Unité de freinage", "Réactance réseau",
  "Filtre CEM", "Filtre harmonique", "Filtre dV/dt", "Filtre sinus", "Marche / arrêt", "Arrêt d’urgence",
  "Consigne 4–20 mA", "Consigne 0–10 V", "Retour vitesse", "Retour courant", "Entrées / sorties TOR",
  "Entrées / sorties analogiques", "Codeur", "Présence de poussière", "Environnement corrosif", "Refroidissement renforcé",
]);

function record(value: unknown): UnknownRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ApiError(400, "INVALID_REQUEST", "Le corps de la demande est invalide.");
  }
  return value as UnknownRecord;
}

function text(input: UnknownRecord, key: string, options: { required?: boolean; max?: number; fallback?: string } = {}) {
  const value = typeof input[key] === "string" ? input[key].trim() : options.fallback ?? "";
  if (options.required && !value) throw new ApiError(400, "VALIDATION_ERROR", `Le champ « ${key} » est obligatoire.`);
  if (value.length > (options.max ?? 160)) throw new ApiError(400, "VALIDATION_ERROR", `Le champ « ${key} » est trop long.`);
  const hasDisallowedControl = [...value].some((character) => {
    const code = character.charCodeAt(0);
    return code < 9 || code === 11 || code === 12 || (code > 13 && code < 32) || code === 127;
  });
  if (hasDisallowedControl) {
    throw new ApiError(400, "VALIDATION_ERROR", `Le champ « ${key} » contient des caractères non autorisés.`);
  }
  return value;
}

function finiteNumber(input: UnknownRecord, key: string, min: number, max: number, fallback?: number) {
  const raw = input[key] === undefined ? fallback : input[key];
  const value = typeof raw === "number" ? raw : Number.NaN;
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new ApiError(400, "VALIDATION_ERROR", `La valeur « ${key} » doit être comprise entre ${min} et ${max}.`);
  }
  return value;
}

function integer(input: UnknownRecord, key: string, min: number, max: number, fallback?: number) {
  const value = finiteNumber(input, key, min, max, fallback);
  if (!Number.isInteger(value)) throw new ApiError(400, "VALIDATION_ERROR", `La valeur « ${key} » doit être un nombre entier.`);
  return value;
}

function boolean(input: UnknownRecord, key: string, fallback = false) {
  const value = input[key];
  if (value === undefined) return fallback;
  if (typeof value !== "boolean") throw new ApiError(400, "VALIDATION_ERROR", `La valeur « ${key} » doit être un booléen.`);
  return value;
}

function choice(input: UnknownRecord, key: string, allowed: Set<string>, fallback?: string) {
  const value = text(input, key, { required: fallback === undefined, max: 80, fallback });
  if (!allowed.has(value)) throw new ApiError(400, "VALIDATION_ERROR", `La valeur « ${key} » n’est pas autorisée.`);
  return value;
}

function stringList(input: UnknownRecord, key: string, maxItems: number) {
  const value = input[key];
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > maxItems) throw new ApiError(400, "VALIDATION_ERROR", `La liste « ${key} » est invalide.`);
  return value.map((item) => {
    if (typeof item !== "string" || !item.trim() || item.length > 180) {
      throw new ApiError(400, "VALIDATION_ERROR", `Un élément de « ${key} » est invalide.`);
    }
    return item.trim();
  });
}

function idList(input: UnknownRecord, key: string, maxItems: number) {
  const value = input[key];
  if (!Array.isArray(value) || !value.length || value.length > maxItems) {
    throw new ApiError(400, "VALIDATION_ERROR", `La liste « ${key} » est invalide.`);
  }
  const ids = value.map((item) => Number(item));
  if (ids.some((item) => !Number.isSafeInteger(item) || item < 1) || new Set(ids).size !== ids.length) {
    throw new ApiError(400, "VALIDATION_ERROR", `Un élément de « ${key} » est invalide.`);
  }
  return ids;
}

function isoCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export type SignupInput = {
  fullName: string;
  email: string;
  entity: string;
  functionTitle: string;
  phone: string;
  password: string;
};

export function validateSignup(value: unknown): SignupInput {
  const input = record(value);
  const email = text(input, "email", { required: true, max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, "VALIDATION_ERROR", "L’adresse email est invalide.");
  const phone = text(input, "phone", { max: 32 });
  if (phone && !/^[+()\d .-]{6,32}$/.test(phone)) throw new ApiError(400, "VALIDATION_ERROR", "Le numéro de téléphone est invalide.");
  return {
    fullName: text(input, "fullName", { required: true, max: 140 }),
    email,
    entity: text(input, "entity", { required: true, max: 140 }),
    functionTitle: text(input, "functionTitle", { max: 140 }),
    phone,
    password: validatePasswordStrength(input.password, email),
  };
}

export function validateLogin(value: unknown) {
  const input = record(value);
  const email = text(input, "email", { required: true, max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, "VALIDATION_ERROR", "L’adresse email est invalide.");
  if (typeof input.password !== "string" || !input.password || input.password.length > 128) {
    throw new ApiError(400, "VALIDATION_ERROR", "Le mot de passe est obligatoire.");
  }
  return { email, password: input.password.normalize("NFKC") };
}

export function validateNewRequest(value: unknown): NewVfdRequest {
  const input = record(value);
  const email = text(input, "email", { required: true, max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, "VALIDATION_ERROR", "L’adresse email est invalide.");
  const desiredDate = text(input, "desiredDate", { required: true, max: 10 });
  if (!isoCalendarDate(desiredDate)) {
    throw new ApiError(400, "VALIDATION_ERROR", "La date souhaitée est invalide.");
  }
  if (desiredDate < new Date().toISOString().slice(0, 10)) {
    throw new ApiError(400, "VALIDATION_ERROR", "La date souhaitée ne peut pas être antérieure à aujourd’hui.");
  }
  const documentIds = idList(input, "documentIds", 12);
  const phone = text(input, "phone", { max: 32 });
  if (phone && !/^[+()\d .-]{6,32}$/.test(phone)) throw new ApiError(400, "VALIDATION_ERROR", "Le numéro de téléphone est invalide.");
  const minOutputFrequencyHz = finiteNumber(input, "minOutputFrequencyHz", 0, 1_000, 0);
  const maxOutputFrequencyHz = finiteNumber(input, "maxOutputFrequencyHz", 0.1, 1_000, 50);
  if (minOutputFrequencyHz >= maxOutputFrequencyHz) {
    throw new ApiError(400, "VALIDATION_ERROR", "La fréquence minimale doit être inférieure à la fréquence maximale.");
  }
  const ipRating = text(input, "ipRating", { required: true, max: 16 }).toUpperCase();
  if (!/^IP[0-6][0-9]K?$/.test(ipRating)) throw new ApiError(400, "VALIDATION_ERROR", "L’indice de protection IP est invalide.");
  const options = stringList(input, "options", 30);
  if (options.some((option) => !technicalOptions.has(option))) {
    throw new ApiError(400, "VALIDATION_ERROR", "Une option technique transmise n’est pas autorisée.");
  }
  const fieldCommentsInput = input.fieldComments === undefined ? {} : record(input.fieldComments);
  const fieldComments = Object.fromEntries(Object.entries(fieldCommentsInput).map(([key, value]) => {
    if (!/^[a-zA-Z][a-zA-Z0-9]{0,49}$/.test(key) || typeof value !== "string" || value.trim().length > 1_000) {
      throw new ApiError(400, "VALIDATION_ERROR", "Un commentaire de champ est invalide ou trop long.");
    }
    return [key, value.trim()];
  }).filter(([, value]) => Boolean(value)));
  if (Object.keys(fieldComments).length > 50) {
    throw new ApiError(400, "VALIDATION_ERROR", "Le nombre de commentaires de champs est invalide.");
  }

  return {
    site: text(input, "site", { required: true, max: 100 }),
    entity: text(input, "entity", { required: true, max: 140 }),
    workshop: text(input, "workshop", { max: 140 }),
    unit: text(input, "unit", { max: 140 }),
    requesterName: text(input, "requesterName", { required: true, max: 140 }),
    requesterRole: text(input, "requesterRole", { max: 140 }),
    email,
    phone,
    equipmentTag: text(input, "equipmentTag", { required: true, max: 80 }),
    equipmentName: text(input, "equipmentName", { required: true, max: 180 }),
    application: choice(input, "application", applications),
    needType: choice(input, "needType", needTypes),
    motorPowerKw: finiteNumber(input, "motorPowerKw", 0.01, 100_000),
    nominalVoltageV: finiteNumber(input, "nominalVoltageV", 1, 50_000),
    nominalCurrentA: finiteNumber(input, "nominalCurrentA", 0.01, 100_000),
    frequencyHz: finiteNumber(input, "frequencyHz", 0.1, 1_000, 50),
    speedRpm: finiteNumber(input, "speedRpm", 0, 100_000, 0),
    motorType: choice(input, "motorType", motorTypes, "Asynchrone"),
    motorCount: integer(input, "motorCount", 1, 1_000, 1),
    supplyVoltageV: finiteNumber(input, "supplyVoltageV", 1, 50_000),
    outputVoltageV: finiteNumber(input, "outputVoltageV", 1, 50_000),
    requiredCurrentA: finiteNumber(input, "requiredCurrentA", 0.01, 100_000),
    minOutputFrequencyHz,
    maxOutputFrequencyHz,
    network: text(input, "network", { required: true, max: 100 }),
    overloadPercent: finiteNumber(input, "overloadPercent", 100, 300, 150),
    neutralSystem: text(input, "neutralSystem", { max: 80 }),
    motorCableLengthM: finiteNumber(input, "motorCableLengthM", 0, 100_000, 0),
    controlMode: (() => {
      const selected = selectedControlModes(
        Array.isArray(input.controlMode)
          ? (input.controlMode as string[])
          : text(input, "controlMode", { required: true, max: 160, fallback: "Vectoriel sans capteur" }),
      ).filter((mode) => controlModes.has(mode));
      if (!selected.length) {
        throw new ApiError(400, "VALIDATION_ERROR", "Sélectionnez au moins un mode de commande.");
      }
      return formatControlModes(selected);
    })(),
    commandLocation: choice(input, "commandLocation", commandLocations, "Distante"),
    protocol: choice(input, "protocol", protocols, "Modbus TCP"),
    dcsController: text(input, "dcsController", { max: 160 }),
    installation: choice(input, "installation", installations),
    ambientTemperatureC: finiteNumber(input, "ambientTemperatureC", -50, 100, 40),
    altitudeM: finiteNumber(input, "altitudeM", -500, 10_000, 0),
    ambientHumidityPercent: finiteNumber(input, "ambientHumidityPercent", 0, 100, 0),
    availableDimensions: text(input, "availableDimensions", { max: 120 }),
    ipRating,
    quantity: integer(input, "quantity", 1, 10_000, 1),
    criticality: choice(input, "criticality", criticalities, "Moyenne") as NewVfdRequest["criticality"],
    desiredDate,
    equipmentState: choice(input, "equipmentState", equipmentStates, "En service"),
    shutdownPossible: boolean(input, "shutdownPossible"),
    electricalDiagrams: boolean(input, "electricalDiagrams"),
    commissioning: boolean(input, "commissioning"),
    training: boolean(input, "training"),
    spareParts: boolean(input, "spareParts"),
    needComment: text(input, "needComment", { max: 1_500 }),
    motorComment: text(input, "motorComment", { max: 1_500 }),
    vfdComment: text(input, "vfdComment", { max: 1_500 }),
    commandComment: text(input, "commandComment", { max: 1_500 }),
    installationComment: text(input, "installationComment", { max: 1_500 }),
    comments: text(input, "comments", { max: 4_000 }),
    fieldComments,
    options,
    documentIds,
  };
}

export function validateRequestUpdate(value: unknown) {
  const input = record(value);
  const id = integer(input, "id", 1, Number.MAX_SAFE_INTEGER);
  const result: { id: number; status?: RequestStatus } = { id };
  if (input.status !== undefined) {
    const status = text(input, "status", { required: true, max: 80 }) as RequestStatus;
    if (!REQUEST_STATUSES.includes(status)) throw new ApiError(400, "VALIDATION_ERROR", "Le statut demandé est invalide.");
    result.status = status;
  }
  if (result.status === undefined) {
    throw new ApiError(400, "VALIDATION_ERROR", "Aucune modification valide n’a été fournie.");
  }
  return result;
}
