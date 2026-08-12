"use client";

import type { SessionUser, VfdRequest } from "../../../../lib/types";
import { formatNumber } from "../lib/format";
import { Metric, SectionTitle } from "./app-shell";
import { RequestTable } from "./request-table";

export function EntityDashboard({ user, requests, onViewAll, onSelect }: {
  user: SessionUser;
  requests: VfdRequest[];
  onViewAll: () => void;
  onSelect: (item: VfdRequest) => void;
}) {
  const totalUnits = requests.reduce((sum, item) => sum + item.quantity, 0);
  const totalPower = requests.reduce((sum, item) => sum + item.motorPowerKw * item.quantity, 0);
  const active = requests.filter((item) => !["Clôturée", "Commande confirmée"].includes(item.status)).length;
  const missing = requests.filter((item) => item.status === "Complément requis").length;
  const validated = requests.filter((item) => ["Validée", "Offre préparée", "Commande confirmée", "Clôturée"].includes(item.status)).length;

  return (
    <>
      <SectionTitle
        eyebrow="PORTAIL ENTITÉ"
        title={`Bonjour ${user.name.split(/\s+/)[0]},`}
        description="Suivez vos besoins VFD et transmettez des spécifications complètes à VARIATECH."
      />
      <div className="metric-grid">
        <Metric label="Demandes actives" value={String(active)} trend={`${missing} à compléter`} tone="orange" icon="ACT" />
        <Metric label="VFD recensés" value={String(totalUnits)} trend="Toutes puissances" tone="green" icon="VFD" />
        <Metric label="Puissance cumulée" value={`${formatNumber(totalPower, 1)} kW`} trend="Puissance × quantité" tone="blue" icon="kW" />
        <Metric label="Demandes validées" value={String(validated)} trend="Dossiers finalisés" tone="violet" icon="VAL" />
      </div>
      <div className="dashboard-grid">
        <section className="card span-2">
          <div className="card-head">
            <div><h2>Demandes récentes</h2><p>Derniers besoins transmis par votre entité</p></div>
            <button className="link-button" onClick={onViewAll}>Voir toutes →</button>
          </div>
          <RequestTable rows={requests.slice(0, 4)} onSelect={onSelect} compact />
        </section>
        <section className="card action-card">
          <span className="action-kicker">NOUVEAU BESOIN</span>
          <div className="vfd-illustration" aria-hidden="true"><div className="vfd-screen">50.0</div><i /><i /><i /></div>
          <h2>Préparez votre demande VFD</h2>
          <p>Rassemblez la plaque moteur, les caractéristiques du réseau et les conditions d’installation avant de lancer le recensement.</p>
          <small><b>01</b> Identification <b>02</b> Technique <b>03</b> Validation</small>
        </section>
      </div>
      <section className="card workflow-card">
        <div className="card-head"><div><h2>Parcours d’une demande</h2><p>De la saisie technique jusqu’à la commande</p></div><span className="live-tag"><i /> 10 étapes</span></div>
        <div className="workflow">
          {[
            ["1", "Demande soumise", "Spécifications envoyées"],
            ["2", "Vérification", "Contrôle de complétude"],
            ["3", "Qualification", "Analyse VARIATECH"],
            ["4", "Solution proposée", "Référence adaptée"],
            ["5", "Validation & offre", "Prête à commander"],
          ].map(([n, label, text], index) => (
            <div className={index < 3 ? "done" : ""} key={n}><span>{index < 2 ? "✓" : n}</span><strong>{label}</strong><small>{text}</small></div>
          ))}
        </div>
      </section>
    </>
  );
}
