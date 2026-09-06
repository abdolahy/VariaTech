"use client";

import type { RequestStatus, VfdRequest } from "../../../../lib/types";
import { formatDate, formatNumber, statusShort } from "../lib/format";
import { StatusBadge } from "./request-table";

export const PIPELINE_COLUMNS = [
  {
    key: "declared",
    label: "Déclarée",
    hint: "Reçue",
    tone: "blue",
    statuses: ["Brouillon", "Soumise", "En vérification"] as RequestStatus[],
  },
  {
    key: "complement",
    label: "Complément",
    hint: "Action requise",
    tone: "amber",
    statuses: ["Complément requis"] as RequestStatus[],
  },
  {
    key: "qualify",
    label: "Qualification",
    hint: "Analyse VARIATECH",
    tone: "navy",
    statuses: ["Qualification technique", "Solution proposée"] as RequestStatus[],
  },
  {
    key: "close",
    label: "Clôture",
    hint: "Validée à commandée",
    tone: "green",
    statuses: ["Validée", "Offre préparée", "Commande confirmée", "Clôturée"] as RequestStatus[],
  },
] as const;

export function requestPower(item: VfdRequest) {
  return item.motorPowerKw * item.quantity;
}

export const STATUS_PICS = {
  inbox: "/icons/status-inbox.jpg",
  qualify: "/icons/status-qualify.jpg",
  complement: "/icons/status-complement.jpg",
  valid: "/icons/status-valid.jpg",
} as const;

export type StatusPicName = keyof typeof STATUS_PICS;

export function StatusPic({ name, size = 48 }: { name: StatusPicName; size?: number }) {
  return (
    <img
      className="status-pic"
      src={STATUS_PICS[name]}
      alt=""
      width={size}
      height={size}
      draggable={false}
    />
  );
}

export function MesKpi({
  label,
  value,
  unit,
  caption,
  ratio,
  tone,
  note,
  pic,
}: {
  label: string;
  value: string;
  unit?: string;
  caption: string;
  ratio: number;
  tone: "navy" | "blue" | "amber" | "green";
  note?: string;
  pic: StatusPicName;
}) {
  return (
    <article className={`mes-kpi mes-kpi-${tone}`}>
      <div className="mes-kpi-top">
        <span className="mes-kpi-icon" aria-hidden="true">
          <StatusPic name={pic} size={48} />
        </span>
        <span>{label}</span>
      </div>
      <strong>
        {value}
        {unit ? <small>{unit}</small> : null}
      </strong>
      <div className="mes-bar" aria-hidden="true">
        <i style={{ width: `${Math.min(100, Math.max(0, ratio * 100))}%` }} />
      </div>
      <p>{caption}</p>
      {note ? <em>{note}</em> : null}
    </article>
  );
}

export function MesLoadBar({ requests }: { requests: VfdRequest[] }) {
  const total = requests.reduce((sum, item) => sum + requestPower(item), 0);
  return (
    <section className="mes-load">
      <header>
        <div>
          <span>Répartition de la charge</span>
          <h2>Puissance par étape de qualification</h2>
        </div>
        <b>
          {formatNumber(total, 1)} <small>kW</small>
        </b>
      </header>
      <div className="mes-load-track" aria-hidden="true">
        {total === 0 ? (
          <i className="mes-swatch-empty" style={{ flexGrow: 1 }} />
        ) : (
          PIPELINE_COLUMNS.map((column) => {
            const kilowatts = requests
              .filter((item) => column.statuses.includes(item.status))
              .reduce((sum, item) => sum + requestPower(item), 0);
            return (
              <i
                key={column.key}
                className={`mes-swatch-${column.tone}`}
                style={{ flexGrow: Math.max(kilowatts, 0), flexBasis: 0 }}
              />
            );
          })
        )}
      </div>
      <ul>
        {PIPELINE_COLUMNS.map((column) => {
          const items = requests.filter((item) => column.statuses.includes(item.status));
          const kilowatts = items.reduce((sum, item) => sum + requestPower(item), 0);
          return (
            <li key={column.key}>
              <i className={`mes-swatch-${column.tone}`} />
              <span>{column.label}</span>
              <b>{formatNumber(kilowatts, 1)} kW</b>
              <small>{items.length} dossier{items.length > 1 ? "s" : ""}</small>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function MesKanban({
  requests,
  onSelect,
  admin = false,
}: {
  requests: VfdRequest[];
  onSelect: (item: VfdRequest) => void;
  admin?: boolean;
}) {
  return (
    <section className="mes-kanban" aria-label="Pipeline de qualification">
      {PIPELINE_COLUMNS.map((column) => {
        const all = requests.filter((item) => column.statuses.includes(item.status));
        const items = all.slice(0, 5);
        const rest = all.length - items.length;
        return (
          <div key={column.key} className={`mes-col mes-col-${column.tone}`}>
            <header>
              <div>
                <span>{column.hint}</span>
                <h3>{column.label}</h3>
              </div>
              <b>{all.length}</b>
            </header>
            <div className="mes-col-body">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="mes-ticket"
                  onClick={() => onSelect(item)}
                >
                  <div className="mes-ticket-top">
                    <code>{item.reference}</code>
                    <StatusBadge status={item.status} admin={admin} />
                  </div>
                  <strong>{item.equipmentTag}</strong>
                  <small>{item.application}</small>
                  {admin ? (
                    <small className="mes-ticket-entity">
                      {item.entity.replace("OCP — ", "")}
                    </small>
                  ) : null}
                  <div className="mes-ticket-meta">
                    <span>
                      {formatNumber(item.motorPowerKw, 1)} kW · {item.quantity} VFD
                    </span>
                    <span className={`criticality ${item.criticality.toLowerCase()}`}>
                      {item.criticality}
                    </span>
                  </div>
                  <em>{formatDate(item.desiredDate)}</em>
                </button>
              ))}
              {!items.length && <p className="mes-col-empty">Aucun dossier</p>}
              {rest > 0 && (
                <p className="mes-col-more">
                  +{rest} autre{rest > 1 ? "s" : ""}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export type MesAlert = {
  id: string | number;
  tone: "info" | "warn" | "ok" | "crit";
  title: string;
  body: string;
  meta: string;
  pic: StatusPicName;
  onOpen: () => void;
};

export function MesAlerts({ items }: { items: MesAlert[] }) {
  return (
    <aside className="mes-alerts">
      <header>
        <div>
          <span>Temps réel</span>
          <h2>Signaux</h2>
        </div>
      </header>
      {items.length ? (
        <ul>
          {items.map((alert) => (
            <li key={alert.id} className={`mes-alert mes-alert-${alert.tone}`}>
              <button type="button" onClick={alert.onOpen}>
                <StatusPic name={alert.pic} size={36} />
                <span>
                  <strong>{alert.title}</strong>
                  <p>{alert.body}</p>
                  <em>{alert.meta}</em>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mes-quiet">Aucune alerte de qualification pour le moment.</p>
      )}
    </aside>
  );
}

export function alertToneFor(status: RequestStatus): MesAlert["tone"] {
  if (status === "Complément requis") return "warn";
  if (["Validée", "Commande confirmée", "Clôturée"].includes(status)) return "ok";
  if (["Qualification technique", "Solution proposée", "Offre préparée"].includes(status)) return "info";
  return "info";
}

export function picForStatus(status: RequestStatus): StatusPicName {
  if (status === "Complément requis") return "complement";
  if (["Validée", "Offre préparée", "Commande confirmée", "Clôturée"].includes(status)) return "valid";
  if (["Qualification technique", "Solution proposée"].includes(status)) return "qualify";
  return "inbox";
}

export { formatDate, formatNumber, statusShort };
