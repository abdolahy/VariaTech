import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const vfdRequests = sqliteTable("vfd_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  reference: text("reference").notNull().unique(),
  status: text("status").notNull().default("Soumise"),
  site: text("site").notNull(),
  entity: text("entity").notNull(),
  workshop: text("workshop").notNull().default(""),
  application: text("application").notNull(),
  needType: text("need_type").notNull(),
  motorPowerKw: real("motor_power_kw").notNull(),
  nominalVoltageV: real("nominal_voltage_v").notNull(),
  quantity: integer("quantity").notNull().default(1),
  criticality: text("criticality").notNull().default("Moyenne"),
  desiredDate: text("desired_date").notNull(),
  requesterEmail: text("requester_email").notNull(),
  assignedProduct: text("assigned_product"),
  payload: text("payload").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("idx_vfd_requests_status").on(table.status),
  index("idx_vfd_requests_entity_date").on(table.entity, table.desiredDate),
  index("idx_vfd_requests_power_voltage").on(table.motorPowerKw, table.nominalVoltageV),
]);

export const catalogueItems = sqliteTable("catalogue_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  reference: text("reference").notNull().unique(),
  name: text("name").notNull(),
  powerKw: real("power_kw").notNull(),
  voltageV: real("voltage_v").notNull(),
  currentA: real("current_a").notNull(),
  status: text("status").notNull(),
  payload: text("payload").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const documents = sqliteTable("documents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestReference: text("request_reference"),
  objectKey: text("object_key").notNull().unique(),
  filename: text("filename").notNull(),
  contentType: text("content_type").notNull(),
  size: integer("size").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("idx_documents_request").on(table.requestReference)]);
