export const REQUEST_STATUSES = [
  "Brouillon",
  "Soumise",
  "En vérification",
  "Complément requis",
  "Qualification technique",
  "Solution proposée",
  "Validée",
  "Offre préparée",
  "Commande confirmée",
  "Clôturée",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const CONTROL_MODES = [
  "V/f",
  "Vectoriel sans capteur",
  "Vectoriel avec codeur",
] as const;

export function selectedControlModes(value: string | string[] | undefined): string[] {
  const parts = Array.isArray(value)
    ? value
    : String(value ?? "").split(/\s*[·,;|/]\s*/);
  const selected = new Set(parts.map((item) => item.trim()).filter(Boolean));
  return CONTROL_MODES.filter((mode) => selected.has(mode));
}

export function formatControlModes(modes: readonly string[]) {
  const selected = new Set(modes);
  return CONTROL_MODES.filter((mode) => selected.has(mode)).join(" · ");
}

export type VfdRequest = {
  id: number;
  reference: string;
  status: RequestStatus;
  site: string;
  entity: string;
  workshop: string;
  unit: string;
  requesterName: string;
  requesterRole: string;
  email: string;
  phone: string;
  equipmentTag: string;
  equipmentName: string;
  application: string;
  needType: string;
  motorPowerKw: number;
  nominalVoltageV: number;
  nominalCurrentA: number;
  frequencyHz: number;
  speedRpm: number;
  motorType: string;
  motorCount: number;
  supplyVoltageV: number;
  outputVoltageV: number;
  requiredCurrentA: number;
  minOutputFrequencyHz: number;
  maxOutputFrequencyHz: number;
  network: string;
  overloadPercent: number;
  neutralSystem?: string;
  motorCableLengthM?: number;
  controlMode: string;
  commandLocation: string;
  protocol: string;
  dcsController?: string;
  installation: string;
  ambientTemperatureC: number;
  altitudeM: number;
  ambientHumidityPercent?: number;
  availableDimensions?: string;
  ipRating: string;
  quantity: number;
  criticality: "Faible" | "Moyenne" | "Haute" | "Critique";
  desiredDate: string;
  equipmentState?: string;
  shutdownPossible?: boolean;
  electricalDiagrams?: boolean;
  commissioning: boolean;
  training: boolean;
  spareParts: boolean;
  needComment?: string;
  motorComment?: string;
  vfdComment?: string;
  commandComment?: string;
  installationComment?: string;
  comments: string;
  fieldComments?: Record<string, string>;
  options: string[];
  attachments: string[];
  createdAt: string;
  updatedAt: string;
};

export type NewVfdRequest = Omit<
  VfdRequest,
  | "id"
  | "reference"
  | "status"
  | "attachments"
  | "createdAt"
  | "updatedAt"
> & { documentIds: number[] };

export type PersistedNewVfdRequest = Omit<NewVfdRequest, "documentIds"> & { attachments: string[] };

export type UserRole = "entity" | "admin";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  entity: string;
  devMode: boolean;
};
