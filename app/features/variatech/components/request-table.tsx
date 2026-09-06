"use client";

import { useState } from "react";
import type { RequestStatus, VfdRequest } from "../../../../lib/types";
import { downloadArchive } from "../client/api";
import { exportRequestsExcel, exportRequestsPdf } from "../client/exports";
import { formatDate, formatNumber, statusShort } from "../lib/format";

export function StatusBadge({ status, admin = false }: { status: RequestStatus; admin?: boolean }) {
  const isNewAdminRequest = admin && (status === "Brouillon" || status === "Soumise");
  const tone = status === "Complément requis"
    ? "warning"
    : ["Validée", "Commande confirmée", "Clôturée"].includes(status)
      ? "success"
      : isNewAdminRequest || status === "Soumise" ? "neutral" : "progress";
  return <span className={`status ${tone}`}>{isNewAdminRequest ? "À traiter" : statusShort[status]}</span>;
}

export function RequestTable({ rows, onSelect, compact = false, admin = false }: {
  rows: VfdRequest[];
  onSelect: (item: VfdRequest) => void;
  compact?: boolean;
  admin?: boolean;
}) {
  return (
    <div className="table-scroll">
      <table className={`request-table ${compact ? "compact" : ""} ${admin ? "admin" : "entity"}`}>
        <thead><tr><th>Référence</th>{admin && <th>Entité</th>}<th>Équipement</th><th>Caractéristiques</th>{!compact && <th>Qté</th>}<th>Échéance</th><th>Statut</th><th /></tr></thead>
        <tbody>{rows.map((item) => (
          <tr key={item.id} onClick={() => onSelect(item)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(item); } }} tabIndex={0}>
            <td><strong>{item.reference}</strong><small>{formatDate(item.createdAt)}</small></td>
            {admin && <td><strong>{item.entity.replace("OCP — ", "")}</strong><small>{item.workshop}</small></td>}
            <td><strong>{item.equipmentTag}</strong><small>{item.application}</small></td>
            <td><strong>{formatNumber(item.motorPowerKw, 1)} kW</strong><small>{formatNumber(item.nominalVoltageV)} V · {item.protocol}{compact ? ` · Qté ${item.quantity}` : ""}</small></td>
            {!compact && <td><strong>{item.quantity}</strong></td>}
            <td><strong>{formatDate(item.desiredDate)}</strong><small className={`criticality ${item.criticality.toLowerCase()}`}>{item.criticality}</small></td>
            <td><StatusBadge status={item.status} admin={admin} /></td>
            <td><button type="button" className="row-action" onClick={(event) => { event.stopPropagation(); onSelect(item); }} aria-label={`Ouvrir ${item.reference}`}>→</button></td>
          </tr>
        ))}</tbody>
      </table>
      {!rows.length && <div className="empty-state"><span>⌕</span><strong>Aucune demande trouvée</strong><p>Modifiez les filtres pour élargir les résultats.</p></div>}
      {compact && rows.length > 0 && <div className="table-footer">Données mises à jour au {formatDate(new Date().toISOString())}</div>}
    </div>
  );
}

export function ExportActions({ requests, baseName, title, primary = false, zip = false }: {
  requests: VfdRequest[];
  baseName: string;
  title: string;
  primary?: boolean;
  zip?: boolean;
}) {
  const [busy, setBusy] = useState<"excel" | "pdf" | "zip" | null>(null);
  const [error, setError] = useState("");

  async function run(format: "excel" | "pdf" | "zip") {
    if (busy) return;
    setBusy(format);
    setError("");
    try {
      if (format === "excel") await exportRequestsExcel(requests, `${baseName}.xlsx`);
      else if (format === "pdf") await exportRequestsPdf(requests, `${baseName}.pdf`, title);
      else await downloadArchive({ scope: "consolidated" });
    } catch {
      setError("Export impossible. Réessayez.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="export-actions">
      <button type="button" className={primary ? "primary" : "outline-button"} disabled={Boolean(busy) || !requests.length} onClick={() => run("excel")}>
        <span aria-hidden="true">XLS</span>{busy === "excel" ? "Préparation…" : "Exporter Excel"}
      </button>
      <button type="button" className="outline-button" disabled={Boolean(busy) || !requests.length} onClick={() => run("pdf")}>
        <span aria-hidden="true">PDF</span>{busy === "pdf" ? "Préparation…" : "Exporter PDF"}
      </button>
      {zip && <button type="button" className="outline-button" disabled={Boolean(busy) || !requests.length} onClick={() => run("zip")}>
        <span aria-hidden="true">ZIP</span>{busy === "zip" ? "Préparation…" : "Télécharger toutes les commandes"}
      </button>}
      {error && <small className="export-error" role="alert">{error}</small>}
    </div>
  );
}
