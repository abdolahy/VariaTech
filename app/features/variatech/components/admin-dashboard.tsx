"use client";

import type { VfdRequest } from "../../../../lib/types";
import { MesKpi } from "./mes-board";
import { ExportActions } from "./request-table";

export function AdminDashboard({
  requests,
  onViewAll,
}: {
  requests: VfdRequest[];
  onSelect: (item: VfdRequest) => void;
  onViewAll: () => void;
}) {
  const inbox = requests.filter((item) => ["Brouillon", "Soumise", "En vérification"].includes(item.status));
  const complement = requests.filter((item) => item.status === "Complément requis");
  const qualifying = requests.filter((item) =>
    ["Qualification technique", "Solution proposée"].includes(item.status),
  );
  const validated = requests.filter((item) =>
    ["Validée", "Offre préparée", "Commande confirmée", "Clôturée"].includes(item.status),
  );
  const ordered = requests.filter((item) => item.status === "Commande confirmée").length;
  const denom = Math.max(requests.length, 1);

  return (
    <div className="mes-home">
      <header className="mes-head">
        <div>
          <span>CENTRE DE PILOTAGE</span>
          <h1>Pilotage Jorf Lasfar</h1>
          <p>
            {requests.length} demande{requests.length > 1 ? "s" : ""} · toutes entités
          </p>
        </div>
        <div className="mes-head-actions">
          <button type="button" className="link-button" onClick={onViewAll}>
            Ouvrir la file
          </button>
          <ExportActions
            requests={requests}
            baseName="rapport-vfd-jorf-lasfar"
            title="Rapport VFD — Jorf Lasfar"
            zip
          />
        </div>
      </header>

      <div className="mes-kpis">
        <MesKpi
          label="À vérifier"
          value={String(inbox.length)}
          caption="Dossiers nouvellement reçus"
          ratio={inbox.length / denom}
          tone="blue"
          pic="inbox"
        />
        <MesKpi
          label="En qualification"
          value={String(qualifying.length)}
          caption="Analyse technique en cours"
          ratio={qualifying.length / denom}
          tone="navy"
          pic="qualify"
        />
        <MesKpi
          label="Complément"
          value={String(complement.length)}
          caption={complement.length ? "Retour demandé à l’entité" : "Aucun complément en attente"}
          ratio={complement.length / denom}
          tone="amber"
          pic="complement"
        />
        <MesKpi
          label="Validées"
          value={String(validated.length)}
          caption={`${ordered} commande${ordered > 1 ? "s" : ""} confirmée${ordered > 1 ? "s" : ""}`}
          ratio={validated.length / denom}
          tone="green"
          pic="valid"
        />
      </div>
    </div>
  );
}
