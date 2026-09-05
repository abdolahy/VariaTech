import type { VfdRequest } from "../../../../lib/types";

export type ConsolidatedRequirement = {
  powerKw: number;
  voltageV: number;
  application: string;
  quantity: number;
  totalPowerKw: number;
  requestCount: number;
  earliestDesiredDate: string;
  entities: string[];
};

function entityName(value: string) {
  return value.replace(/^OCP\s*[—-]\s*/, "").trim();
}

export function safeSpreadsheetValue(value: string | number) {
  if (typeof value !== "string") return value;
  return /^[=+\-@]/.test(value) ? `'${value}` : value;
}

export function consolidateRequests(requests: VfdRequest[]): ConsolidatedRequirement[] {
  const groups = new Map<string, {
    powerKw: number;
    voltageV: number;
    application: string;
    quantity: number;
    requestCount: number;
    earliestDesiredDate: string;
    entities: Set<string>;
  }>();

  requests.forEach((request) => {
    const application = request.application.trim();
    const key = JSON.stringify([request.motorPowerKw, request.nominalVoltageV, application.toLocaleLowerCase("fr")]);
    const current = groups.get(key);

    if (current) {
      current.quantity += request.quantity;
      current.requestCount += 1;
      current.entities.add(entityName(request.entity));
      if (request.desiredDate < current.earliestDesiredDate) current.earliestDesiredDate = request.desiredDate;
      return;
    }

    groups.set(key, {
      powerKw: request.motorPowerKw,
      voltageV: request.nominalVoltageV,
      application,
      quantity: request.quantity,
      requestCount: 1,
      earliestDesiredDate: request.desiredDate,
      entities: new Set([entityName(request.entity)]),
    });
  });

  return [...groups.values()]
    .map((group) => ({
      ...group,
      totalPowerKw: group.powerKw * group.quantity,
      entities: [...group.entities].sort((a, b) => a.localeCompare(b, "fr")),
    }))
    .sort((a, b) => b.totalPowerKw - a.totalPowerKw
      || a.powerKw - b.powerKw
      || a.voltageV - b.voltageV
      || a.application.localeCompare(b.application, "fr"));
}

export function volumeByEntity(requests: VfdRequest[]) {
  const totals = requests.reduce<Record<string, number>>((accumulator, request) => {
    const entity = entityName(request.entity);
    accumulator[entity] = (accumulator[entity] ?? 0) + request.quantity;
    return accumulator;
  }, {});

  return Object.entries(totals).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"));
}

export function volumeBy(requests: VfdRequest[], label: (request: VfdRequest) => string) {
  const totals = requests.reduce<Record<string, number>>((accumulator, request) => {
    const key = label(request);
    accumulator[key] = (accumulator[key] ?? 0) + request.quantity;
    return accumulator;
  }, {});

  return Object.entries(totals).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr", { numeric: true }));
}

export function desiredQuarter(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Date non renseignée";
  return `T${Math.floor(date.getMonth() / 3) + 1} ${date.getFullYear()}`;
}
