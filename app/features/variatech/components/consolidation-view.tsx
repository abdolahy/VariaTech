"use client";

import { useMemo, useState } from "react";
import type { VfdRequest } from "../../../../lib/types";
import { downloadArchive } from "../client/api";
import { exportConsolidationExcel, exportConsolidationPdf } from "../client/exports";
import { formatDate, formatNumber } from "../lib/format";
import { consolidateRequests, desiredQuarter, volumeBy, volumeByEntity } from "../lib/consolidation";
import { Metric, SectionTitle } from "./app-shell";

function ConsolidationExportActions({ rows, requests }: { rows: ReturnType<typeof consolidateRequests>; requests: VfdRequest[] }) {
  const [busy, setBusy] = useState<"excel" | "pdf" | "zip" | null>(null);
  const [error, setError] = useState("");

  async function run(format: "excel" | "pdf" | "zip") {
    if (busy) return;
    setBusy(format);
    setError("");
    try {
      if (format === "excel") await exportConsolidationExcel(rows, requests, "consolidation-vfd.xlsx");
      else if (format === "pdf") await exportConsolidationPdf(rows, requests, "consolidation-vfd.pdf");
      else await downloadArchive({ scope: "consolidated" });
    } catch {
      setError("Export impossible. Réessayez.");
    } finally {
      setBusy(null);
    }
  }

  return <div className="export-actions">
    <button type="button" className="primary" disabled={Boolean(busy) || !rows.length} onClick={() => run("excel")}><span aria-hidden="true">XLS</span>{busy === "excel" ? "Préparation…" : "Exporter Excel"}</button>
    <button type="button" className="outline-button" disabled={Boolean(busy) || !rows.length} onClick={() => run("pdf")}><span aria-hidden="true">PDF</span>{busy === "pdf" ? "Préparation…" : "Exporter PDF"}</button>
    <button type="button" className="outline-button" disabled={Boolean(busy) || !requests.length} onClick={() => run("zip")}><span aria-hidden="true">ZIP</span>{busy === "zip" ? "Préparation…" : "Télécharger toutes les commandes"}</button>
    {error && <small className="export-error" role="alert">{error}</small>}
  </div>;
}

function VolumeBreakdown({ title, description, entries }: {
  title: string;
  description: string;
  entries: Array<[string, number]>;
}) {
  const maximum = Math.max(...entries.map(([, value]) => value), 1);
  return <section className="card breakdown-card">
    <div className="card-head"><div><h2>{title}</h2><p>{description}</p></div></div>
    <div className="breakdown-list">
      {entries.map(([label, value]) => <div className="entity-bar" key={label}><div><span>{label}</span><strong>{value}</strong></div><div><i style={{ width: `${(value / maximum) * 100}%` }} /></div></div>)}
      {!entries.length && <div className="empty-state compact"><strong>Aucune donnée</strong><p>Aucun besoin ne correspond aux filtres.</p></div>}
    </div>
  </section>;
}

export function ConsolidationView({ requests }: { requests: VfdRequest[] }) {
  const [query, setQuery] = useState("");
  const [voltage, setVoltage] = useState("all");
  const [entity, setEntity] = useState("all");
  const voltages = useMemo(() => [...new Set(requests.map((item) => item.nominalVoltageV))].sort((a, b) => a - b), [requests]);
  const entities = useMemo(() => [...new Set(requests.map((item) => item.entity))].sort((a, b) => a.localeCompare(b, "fr")), [requests]);
  const filtered = useMemo(() => requests.filter((item) => {
    const searchable = `${item.reference} ${item.entity} ${item.application} ${item.equipmentTag}`.toLocaleLowerCase("fr");
    return searchable.includes(query.trim().toLocaleLowerCase("fr"))
      && (voltage === "all" || item.nominalVoltageV === Number(voltage))
      && (entity === "all" || item.entity === entity);
  }), [entity, query, requests, voltage]);
  const grouped = useMemo(() => consolidateRequests(filtered), [filtered]);
  const byEntity = useMemo(() => volumeByEntity(filtered), [filtered]);
  const maxEntity = Math.max(...byEntity.map(([, value]) => value), 1);
  const totalUnits = filtered.reduce((sum, item) => sum + item.quantity, 0);
  const totalPower = filtered.reduce((sum, item) => sum + item.motorPowerKw * item.quantity, 0);
  const urgent = filtered.filter((item) => ["Haute", "Critique"].includes(item.criticality)).length;
  const validated = filtered.filter((item) => ["Validée", "Offre préparée", "Commande confirmée", "Clôturée"].includes(item.status)).length;
  const orders = filtered.filter((item) => ["Commande confirmée", "Clôturée"].includes(item.status)).length;
  const newEquipment = filtered.filter((item) => item.needType === "Nouveau VFD").length;
  const replacements = filtered.filter((item) => item.needType.includes("Remplacement") || item.needType === "Retrofit").length;
  const byPower = useMemo(() => volumeBy(filtered, (item) => `${formatNumber(item.motorPowerKw, 2)} kW`), [filtered]);
  const byVoltage = useMemo(() => volumeBy(filtered, (item) => `${formatNumber(item.nominalVoltageV)} V`), [filtered]);
  const byApplication = useMemo(() => volumeBy(filtered, (item) => item.application), [filtered]);
  const byDeadline = useMemo(() => volumeBy(filtered, (item) => desiredQuarter(item.desiredDate)), [filtered]);

  return (
    <>
      <SectionTitle eyebrow="ANALYSE DES VOLUMES" title="Consolidation des besoins" description="Regroupez les besoins par puissance, tension et application pour préparer les consultations fournisseurs." action={<ConsolidationExportActions rows={grouped} requests={filtered} />} />
      <div className="metric-grid admin-metrics">
        <Metric label="VFD demandés" value={String(totalUnits)} trend={`${filtered.length} demandes`} tone="green" icon="VFD" />
        <Metric label="Puissance cumulée" value={`${formatNumber(totalPower, 1)} kW`} trend="Puissance exacte × quantité" tone="blue" icon="kW" />
        <Metric label="Besoins urgents" value={String(urgent)} trend="Criticité haute ou critique" tone="orange" icon="URG" />
        <Metric label="Commandes obtenues" value={String(orders)} trend="Confirmées ou clôturées" tone="violet" icon="CMD" />
      </div>
      <div className="consolidation-summary">
        <div><span>Nouveaux équipements</span><strong>{newEquipment}</strong><small>Demandes de nouveaux VFD</small></div>
        <div><span>Remplacements & retrofit</span><strong>{replacements}</strong><small>Besoins de renouvellement</small></div>
        <div><span>Demandes validées</span><strong>{validated}</strong><small>Validées ou à une étape ultérieure</small></div>
      </div>
      <section className="card consolidation-filters" aria-label="Filtres de consolidation">
        <div className="filters">
          <label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Rechercher dans la consolidation" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Référence, entité, application ou tag…" /></label>
          <select aria-label="Filtrer par tension" value={voltage} onChange={(event) => setVoltage(event.target.value)}><option value="all">Toutes les tensions</option>{voltages.map((value) => <option key={value} value={value}>{value} V</option>)}</select>
          <select aria-label="Filtrer par entité" value={entity} onChange={(event) => setEntity(event.target.value)}><option value="all">Toutes les entités</option>{entities.map((value) => <option key={value} value={value}>{value.replace(/^OCP\s*[—-]\s*/, "")}</option>)}</select>
          <span className="result-count">{grouped.length} ligne{grouped.length > 1 ? "s" : ""}</span>
        </div>
      </section>
      <div className="dashboard-grid">
        <section className="card span-2 table-card">
          <div className="card-head"><div><h2>Matrice consolidée</h2><p>Puissance, tension, usage et échéance réelle</p></div><span className="data-tag">Données à jour</span></div>
          <div className="table-scroll">
            <table className="consolidation-table">
              <thead><tr><th>Puissance</th><th>Tension</th><th>Application</th><th>Qté</th><th>Puissance cumulée</th><th>1re échéance</th><th>Entités</th></tr></thead>
              <tbody>{grouped.map((item) => (
                <tr key={`${item.powerKw}-${item.voltageV}-${item.application}`}>
                  <td><strong>{formatNumber(item.powerKw, 1)} kW</strong></td><td>{formatNumber(item.voltageV)} V</td><td>{item.application}<small>{item.requestCount} demande{item.requestCount > 1 ? "s" : ""}</small></td><td><b className="quantity-pill">{item.quantity}</b></td><td>{formatNumber(item.totalPowerKw, 1)} kW</td><td>{formatDate(item.earliestDesiredDate)}</td><td>{item.entities.join(", ")}</td>
                </tr>
              ))}</tbody>
            </table>
            {!grouped.length && <div className="empty-state"><span aria-hidden="true">⌕</span><strong>Aucun besoin à consolider</strong><p>Modifiez les filtres pour afficher davantage de résultats.</p></div>}
          </div>
        </section>
        <section className="card entity-volume">
          <div className="card-head"><div><h2>Besoins par entité</h2><p>Volume d’unités déclaré</p></div></div>
          {byEntity.map(([entity, value]) => <div className="entity-bar" key={entity}><div><span>{entity}</span><strong>{value}</strong></div><div><i style={{ width: `${(value / maxEntity) * 100}%` }} /></div></div>)}
          {!byEntity.length && <div className="empty-state compact"><strong>Aucune donnée</strong><p>Aucune entité ne correspond aux filtres.</p></div>}
        </section>
      </div>
      <div className="consolidation-breakdowns">
        <VolumeBreakdown title="Quantités par puissance" description="Valeurs exactes saisies" entries={byPower} />
        <VolumeBreakdown title="Quantités par tension" description="Unités recensées" entries={byVoltage} />
        <VolumeBreakdown title="Quantités par application" description="Répartition des usages" entries={byApplication} />
        <VolumeBreakdown title="Besoins par échéance" description="Regroupement trimestriel" entries={byDeadline} />
      </div>
      <section className="insight-banner"><div className="insight-icon">VFD</div><div><strong>Synthèse prête à partager</strong><p>Les exports reprennent les lignes consolidées visibles, avec la quantité totale, la première échéance et les entités concernées.</p></div><span className="data-tag">Données partenaires exclues</span></section>
    </>
  );
}
