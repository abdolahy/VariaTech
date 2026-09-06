"use client";

import type { SessionUser, VfdRequest } from "../../../../lib/types";
import { MesKpi } from "./mes-board";

export function EntityDashboard({
  user,
  requests,
  onNew,
}: {
  user: SessionUser;
  requests: VfdRequest[];
  onViewAll: () => void;
  onSelect: (item: VfdRequest) => void;
  onNew: () => void;
}) {
  const firstName = user.name.split(/\s+/)[0] || user.name;
  const open = requests.filter((item) => !["Clôturée", "Commande confirmée"].includes(item.status));
  const waiting = requests.filter((item) => item.status === "Complément requis");
  const qualifying = requests.filter((item) =>
    ["Qualification technique", "Solution proposée"].includes(item.status),
  );
  const validated = requests.filter((item) =>
    ["Validée", "Offre préparée", "Commande confirmée", "Clôturée"].includes(item.status),
  );
  const denom = Math.max(requests.length, 1);

  return (
    <div className="mes-home">
      <header className="mes-head">
        <div>
          <span>PORTAIL ENTITÉ</span>
          <h1>Bonjour, {firstName}</h1>
          <p>
            {user.entity} · {requests[0]?.site || "Jorf Lasfar"} · suivi des demandes
          </p>
        </div>
      </header>

      <div className="mes-kpis">
        <MesKpi
          label="Dossiers ouverts"
          value={String(open.length)}
          caption={`${requests.length} demande${requests.length > 1 ? "s" : ""} au total`}
          ratio={open.length / denom}
          tone="blue"
          pic="inbox"
        />
        <MesKpi
          label="En qualification"
          value={String(qualifying.length)}
          caption="Analyse technique VARIATECH"
          ratio={qualifying.length / denom}
          tone="navy"
          pic="qualify"
        />
        <MesKpi
          label="Complément"
          value={String(waiting.length)}
          caption={waiting.length ? "Action requise de votre côté" : "Aucun dossier bloqué"}
          ratio={waiting.length / denom}
          tone="amber"
          pic="complement"
        />
        <MesKpi
          label="Validées"
          value={String(validated.length)}
          caption="Validées, commandées ou clôturées"
          ratio={validated.length / denom}
          tone="green"
          pic="valid"
        />
      </div>
      {!requests.length && (
        <div className="empty-state mes-empty">
          <strong>Aucun dossier</strong>
          <p>La première demande ouvre le recensement VFD de votre entité.</p>
          <button type="button" className="primary" onClick={onNew}>
            Créer une demande
          </button>
        </div>
      )}
    </div>
  );
}
