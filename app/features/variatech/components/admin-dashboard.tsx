"use client";

import type { VfdRequest } from "../../../../lib/types";
import { formatNumber } from "../lib/format";
import { Metric, SectionTitle } from "./app-shell";
import { ExportActions, RequestTable } from "./request-table";

function VoltageDonut({ requests }: { requests: VfdRequest[] }) {
  const grouped = requests.reduce<Record<string, number>>((acc, item) => {
    const key = `${item.nominalVoltageV} V`;
    acc[key] = (acc[key] ?? 0) + item.quantity;
    return acc;
  }, {});
  const entries = Object.entries(grouped).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  const palette = ["#176558", "#d0a34c", "#5e7fa8", "#8a6da8", "#a5634a"];
  const segments = entries.map(([, value], index) => {
    const start = total ? (entries.slice(0, index).reduce((sum, [, entryValue]) => sum + entryValue, 0) / total) * 360 : 0;
    const end = start + (total ? (value / total) * 360 : 0);
    return `${palette[index % palette.length]} ${start}deg ${end}deg`;
  }).join(", ");

  return (
    <div className="donut-wrap">
      <div className="donut" style={{ background: `conic-gradient(${segments || "#dfe7e4 0deg 360deg"})` }}><div><strong>{total}</strong><span>VFD</span></div></div>
      <div className="donut-legend">{entries.map(([label, value], index) => <div key={label}><i style={{ background: palette[index % palette.length] }} /><span>{label}</span><strong>{value}</strong></div>)}</div>
    </div>
  );
}

export function AdminDashboard({ requests, onSelect, onViewAll }: {
  requests: VfdRequest[];
  onSelect: (item: VfdRequest) => void;
  onViewAll: () => void;
}) {
  const totalUnits = requests.reduce((sum, item) => sum + item.quantity, 0);
  const totalPower = requests.reduce((sum, item) => sum + item.motorPowerKw * item.quantity, 0);
  const urgent = requests.filter((item) => ["Haute", "Critique"].includes(item.criticality)).length;
  const pipeline = [
    ["À vérifier", requests.filter((item) => ["Soumise", "En vérification"].includes(item.status)).length, "#d99126"],
    ["À qualifier", requests.filter((item) => ["Complément requis", "Qualification technique"].includes(item.status)).length, "#348b7a"],
    ["Proposées", requests.filter((item) => item.status === "Solution proposée").length, "#6483b8"],
    ["Validées +", requests.filter((item) => ["Validée", "Offre préparée", "Commande confirmée", "Clôturée"].includes(item.status)).length, "#1a6a59"],
  ] as const;

  return (
    <>
      <SectionTitle eyebrow="CENTRE DE PILOTAGE" title="Consolidation Jorf Lasfar" description="Vue opérationnelle des besoins VFD déclarés par l’ensemble des entités." action={<ExportActions requests={requests} baseName="rapport-vfd-jorf-lasfar" title="Rapport VFD — Jorf Lasfar" />} />
      <div className="metric-grid admin-metrics">
        <Metric label="VFD demandés" value={String(totalUnits)} trend={`${requests.length} demandes`} tone="green" icon="VFD" />
        <Metric label="Puissance installée" value={`${formatNumber(totalPower, 1)} kW`} trend="Puissance × quantité" tone="blue" icon="kW" />
        <Metric label="Besoins prioritaires" value={String(urgent)} trend="Criticité haute ou critique" tone="orange" icon="URG" />
        <Metric label="Commandes obtenues" value={String(requests.filter((item) => item.status === "Commande confirmée").length)} trend="Dossiers commandés" tone="violet" icon="CMD" />
      </div>
      <div className="dashboard-grid admin-grid">
        <section className="card span-2 pipeline-card">
          <div className="card-head"><div><h2>Pipeline de qualification</h2><p>Répartition des demandes selon l’étape en cours</p></div><button className="link-button" onClick={onViewAll}>Ouvrir la file →</button></div>
          <div className="pipeline-bars">{pipeline.map(([label, value, color]) => (
            <div key={label}><div><span>{label}</span><strong>{value}</strong></div><div className="bar"><i style={{ width: `${Math.min(100, Math.max(8, value * 24))}%`, background: color }} /></div></div>
          ))}</div>
          <div className="pipeline-total"><span>Volume total recensé</span><strong>{totalUnits} unités</strong><span className="delta">Consolidation automatique</span></div>
        </section>
        <section className="card voltage-card"><div className="card-head"><div><h2>Répartition tension</h2><p>Unités recensées</p></div></div><VoltageDonut requests={requests} /></section>
      </div>
      <section className="card">
        <div className="card-head"><div><h2>Priorités de qualification</h2><p>Demandes nécessitant une action VARIATECH</p></div><button className="link-button" onClick={onViewAll}>Voir toutes →</button></div>
        <RequestTable rows={[...requests].sort((a, b) => (b.criticality === "Critique" ? 1 : 0) - (a.criticality === "Critique" ? 1 : 0)).slice(0, 4)} onSelect={onSelect} admin />
      </section>
    </>
  );
}
