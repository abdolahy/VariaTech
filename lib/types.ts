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
  options: string[];
  attachments: string[];
  assignedProduct?: string;
  partnerReference?: string;
  partnerModel?: string;
  purchaseCost?: number;
  supplierLeadTime?: string;
  warranty?: string;
  integrationLevel?: string;
  spareAvailability?: string;
  createdAt: string;
  updatedAt: string;
};

export type CatalogueItem = {
  id: number;
  name: string;
  reference: string;
  powerKw: number;
  voltageV: number;
  currentA: number;
  overloadPercent: number;
  ipRating: string;
  protocols: string[];
  applications: string[];
  options: string[];
  status: "Disponible" | "En qualification" | "Sur demande";
  partnerReference?: string;
  partnerModel?: string;
  purchaseCost?: number;
  supplierLeadTime?: string;
  warranty?: string;
  integrationLevel?: string;
  spareAvailability?: string;
};

export type NewVfdRequest = Omit<
  VfdRequest,
  | "id"
  | "reference"
  | "status"
  | "assignedProduct"
  | "partnerReference"
  | "partnerModel"
  | "purchaseCost"
  | "supplierLeadTime"
  | "warranty"
  | "integrationLevel"
  | "spareAvailability"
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
