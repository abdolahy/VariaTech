import assert from "node:assert/strict";
import test from "node:test";
import { demoRequests } from "../lib/demo-data.ts";
import {
  consolidateRequests,
  desiredQuarter,
  safeSpreadsheetValue,
  volumeBy,
  volumeByEntity,
} from "../app/features/variatech/lib/consolidation.ts";

function request(overrides = {}) {
  return { ...demoRequests[0], ...overrides };
}

test("consolidates exact power, voltage and normalized application", () => {
  const rows = consolidateRequests([
    request({
      id: 101,
      application: " Pompe ",
      quantity: 2,
      desiredDate: "2027-03-10",
      entity: "OCP — Laverie",
    }),
    request({
      id: 102,
      application: "pompe",
      quantity: 3,
      desiredDate: "2026-12-01",
      entity: "OCP - EMAPHOS",
    }),
  ]);

  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0], {
    powerKw: 75,
    voltageV: 690,
    application: "Pompe",
    quantity: 5,
    totalPowerKw: 375,
    requestCount: 2,
    earliestDesiredDate: "2026-12-01",
    entities: ["EMAPHOS", "Laverie"],
  });
});

test("keeps technically distinct requirements separate and ranks installed power", () => {
  const rows = consolidateRequests([
    request({ id: 201, motorPowerKw: 75, nominalVoltageV: 690, quantity: 1 }),
    request({ id: 202, motorPowerKw: 75, nominalVoltageV: 400, quantity: 2 }),
    request({ id: 203, motorPowerKw: 90, nominalVoltageV: 690, quantity: 4 }),
    request({ id: 204, motorPowerKw: 75, nominalVoltageV: 690, application: "Ventilateur", quantity: 3 }),
  ]);

  assert.equal(rows.length, 4);
  assert.deepEqual(rows.map((row) => row.totalPowerKw), [360, 225, 150, 75]);
});

test("computes quantity breakdowns with normalized entity labels", () => {
  const requests = [
    request({ id: 301, entity: "OCP — Laverie", quantity: 2, application: "Pompe" }),
    request({ id: 302, entity: "OCP - Laverie", quantity: 4, application: "Pompe" }),
    request({ id: 303, entity: "EMAPHOS", quantity: 3, application: "Ventilateur" }),
  ];

  assert.deepEqual(volumeByEntity(requests), [["Laverie", 6], ["EMAPHOS", 3]]);
  assert.deepEqual(volumeBy(requests, (item) => item.application), [["Pompe", 6], ["Ventilateur", 3]]);
});

test("labels desired dates by calendar quarter", () => {
  assert.equal(desiredQuarter("2026-01-01"), "T1 2026");
  assert.equal(desiredQuarter("2026-12-31"), "T4 2026");
  assert.equal(desiredQuarter("not-a-date"), "Date non renseignée");
});

test("neutralizes spreadsheet formula prefixes in exported user text", () => {
  assert.equal(safeSpreadsheetValue("=HYPERLINK(\"https://example.net\")"), "'=HYPERLINK(\"https://example.net\")");
  assert.equal(safeSpreadsheetValue("+1+1"), "'+1+1");
  assert.equal(safeSpreadsheetValue("Pompe P-101"), "Pompe P-101");
  assert.equal(safeSpreadsheetValue(75), 75);
});
