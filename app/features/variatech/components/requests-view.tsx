"use client";

import { useMemo, useState } from "react";
import type { VfdRequest } from "../../../../lib/types";
import { REQUEST_STATUSES } from "../../../../lib/types";
import { SectionTitle } from "./app-shell";
import { ExportActions, RequestTable } from "./request-table";

export function RequestsView({ requests, admin, onSelect }: {
  requests: VfdRequest[];
  admin: boolean;
  onSelect: (item: VfdRequest) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Tous les statuts");
  const [voltage, setVoltage] = useState("Toutes les tensions");
  const voltages = useMemo(() => [...new Set(requests.map((item) => item.nominalVoltageV))].sort((a, b) => a - b), [requests]);
  const statusOptions = admin
    ? REQUEST_STATUSES.filter((item) => !["Brouillon", "Soumise", "Solution proposée"].includes(item))
    : REQUEST_STATUSES;
  const filtered = requests.filter((item) => {
    const matchesQuery = `${item.reference} ${item.equipmentTag} ${item.entity} ${item.application}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === "Tous les statuts" || item.status === status;
    const matchesVoltage = voltage === "Toutes les tensions" || item.nominalVoltageV === Number(voltage);
    return matchesQuery && matchesStatus && matchesVoltage;
  });

  return (
    <>
      <SectionTitle
        eyebrow={admin ? "QUALIFICATION TECHNIQUE" : "RECENSEMENT VFD"}
        title={admin ? "Demandes à analyser" : "Mes demandes"}
        description={admin
          ? "Vérifiez les spécifications et faites avancer chaque demande dans son traitement."
          : "Consultez, filtrez et suivez l’avancement de chaque besoin transmis."}
        action={<ExportActions requests={filtered} baseName={admin ? "qualification-vfd" : "mes-demandes-vfd"} title={admin ? "Demandes à qualifier" : "Mes demandes VFD"} />}
      />
      <section className="card table-card">
        <div className="filters">
          <label className="search-field"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une référence, un tag, une entité…" /></label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}><option>Tous les statuts</option>{statusOptions.map((item) => <option key={item}>{item}</option>)}</select>
          <select value={voltage} onChange={(event) => setVoltage(event.target.value)}><option>Toutes les tensions</option>{voltages.map((value) => <option key={value} value={value}>{value} V</option>)}</select>
          <span className="result-count">{filtered.length} demande{filtered.length > 1 ? "s" : ""}</span>
        </div>
        <RequestTable rows={filtered} onSelect={onSelect} admin={admin} />
      </section>
    </>
  );
}
