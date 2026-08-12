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
        title={`Bonjour ${user.name.split(/\s+/)[0]}`}
        description="Déclarez vos besoins VFD, complétez les données techniques et suivez leur qualification par VARIATECH."
      />

      <div className="metric-grid industrial-metrics">
        <Metric label="Demandes actives" value={String(active)} trend={`${missing} à compléter`} tone="orange" icon="01" />
        <Metric label="VFD recensés" value={String(totalUnits)} trend="Unités déclarées" tone="green" icon="02" />
        <Metric label="Puissance cumulée" value={`${formatNumber(totalPower, 1)} kW`} trend="Puissance × quantité" tone="blue" icon="03" />
        <Metric label="Demandes validées" value={String(validated)} trend="Dossiers finalisés" tone="violet" icon="04" />
      </div>

      <section className="card industrial-table-card">
        <div className="card-head">
          <div>
            <span className="section-index">DERNIÈRES DEMANDES</span>
            <h2>Activité récente</h2>
            <p>Les dernières demandes enregistrées pour votre entité.</p>
          </div>
          <button className="link-button" onClick={onViewAll}>Toutes les demandes</button>
        </div>
        <RequestTable rows={requests.slice(0, 6)} onSelect={onSelect} compact />
      </section>

      <section className="process-strip" aria-label="Cycle de traitement d’une demande">
        <div><span>01</span><strong>Saisie</strong><small>Besoin et données moteur</small></div>
        <div><span>02</span><strong>Vérification</strong><small>Contrôle de complétude</small></div>
        <div><span>03</span><strong>Qualification</strong><small>Analyse VARIATECH</small></div>
        <div><span>04</span><strong>Validation</strong><small>Solution et offre</small></div>
      </section>
    </>
  );
}
