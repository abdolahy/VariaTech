"use client";

import { useMemo } from "react";
import type { VfdRequest } from "../../../../lib/types";
import { formatDate, formatNumber } from "../lib/format";
import { SectionTitle } from "./app-shell";
import { ExportActions } from "./request-table";

export function ConsolidationView({ requests }: { requests: VfdRequest[] }) {
  const grouped = useMemo(() => {
    const map = new Map<string, { power: number; voltage: number; application: string; quantity: number; deadline: string }>();
    requests.forEach((item) => {
      const key = `${item.motorPowerKw}-${item.nominalVoltageV}-${item.application}`;
      const current = map.get(key);
      if (current) current.quantity += item.quantity;
      else map.set(key, { power: item.motorPowerKw, voltage: item.nominalVoltageV, application: item.application, quantity: item.quantity, deadline: item.desiredDate });
    });
    return [...map.values()].sort((a, b) => a.power - b.power);
  }, [requests]);

  const byEntity = useMemo(() => Object.entries(requests.reduce<Record<string, number>>((acc, item) => {
    const entity = item.entity.replace("OCP — ", "");
    acc[entity] = (acc[entity] ?? 0) + item.quantity;
    return acc;
  }, {})).sort((a, b) => b[1] - a[1]), [requests]);
  const maxEntity = Math.max(...byEntity.map(([, value]) => value), 1);

  return (
    <>
      <SectionTitle eyebrow="ANALYSE DES VOLUMES" title="Consolidation des besoins" description="Regroupez les puissances exactes saisies pour orienter les priorités industrielles et fournisseurs." action={<ExportActions requests={requests} baseName="consolidation-vfd" title="Consolidation des besoins VFD" primary />} />
      <div className="consolidation-summary">
        <div><span>Puissances distinctes</span><strong>{new Set(requests.map((item) => item.motorPowerKw)).size}</strong><small>Aucun palier imposé</small></div>
        <div><span>Tensions recensées</span><strong>{new Set(requests.map((item) => item.nominalVoltageV)).size}</strong><small>Valeurs déclarées</small></div>
        <div><span>Applications couvertes</span><strong>{new Set(requests.map((item) => item.application)).size}</strong><small>Sur le périmètre actuel</small></div>
      </div>
      <div className="dashboard-grid">
        <section className="card span-2 table-card">
          <div className="card-head"><div><h2>Matrice consolidée</h2><p>Puissance, tension, usage et échéance réelle</p></div><span className="data-tag">Données à jour</span></div>
          <div className="table-scroll">
            <table className="consolidation-table">
              <thead><tr><th>Puissance saisie</th><th>Tension</th><th>Application</th><th>Quantité</th><th>Puissance cumulée</th><th>Échéance</th></tr></thead>
              <tbody>{grouped.map((item) => (
                <tr key={`${item.power}-${item.voltage}-${item.application}`}>
                  <td><strong>{formatNumber(item.power, 1)} kW</strong></td><td>{formatNumber(item.voltage)} V</td><td>{item.application}</td><td><b className="quantity-pill">{item.quantity}</b></td><td>{formatNumber(item.power * item.quantity, 1)} kW</td><td>{formatDate(item.deadline)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
        <section className="card entity-volume">
          <div className="card-head"><div><h2>Besoins par entité</h2><p>Volume d’unités déclaré</p></div></div>
          {byEntity.map(([entity, value]) => <div className="entity-bar" key={entity}><div><span>{entity}</span><strong>{value}</strong></div><div><i style={{ width: `${(value / maxEntity) * 100}%` }} /></div></div>)}
        </section>
      </div>
      <section className="insight-banner"><div className="insight-icon">VFD</div><div><strong>Synthèse exploitable</strong><p>La matrice met en évidence les tensions et puissances dominantes. Les exports Excel et PDF sont prêts pour la qualification et la consultation fournisseur.</p></div><span className="data-tag">Données partenaires exclues</span></section>
    </>
  );
}
