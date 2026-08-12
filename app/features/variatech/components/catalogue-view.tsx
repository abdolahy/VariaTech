"use client";

import { useMemo, useState } from "react";
import type { CatalogueItem } from "../../../../lib/types";
import { formatNumber } from "../lib/format";
import { SectionTitle } from "./app-shell";

export function StatusProduct({ status }: { status: CatalogueItem["status"] }) {
  const tone = status === "Disponible" ? "available" : status === "En qualification" ? "qualifying" : "on-demand";
  return <span className={`product-status ${tone}`}><i />{status}</span>;
}

export function CatalogueView({ items, admin, onSelect }: {
  items: CatalogueItem[];
  admin: boolean;
  onSelect: (item: CatalogueItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const voltages = useMemo(() => [...new Set(items.map((item) => item.voltageV))].sort((a, b) => a - b), [items]);
  const filtered = items.filter((item) => {
    const matchesQuery = `${item.name} ${item.reference} ${item.applications.join(" ")}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === "all" || (filter === "available" ? item.status === "Disponible" : item.voltageV === Number(filter));
    return matchesQuery && matchesFilter;
  });

  return (
    <>
      <SectionTitle eyebrow={admin ? "RÉFÉRENTIEL PRODUIT" : "SOLUTIONS VARIATECH"} title={admin ? "Catalogue & équivalences" : "Catalogue VFD dynamique"} description={admin ? "Consultez les références VARIATECH et les données partenaires strictement internes." : "Explorez les solutions qualifiées. La puissance reste une caractéristique produit, jamais un choix imposé."} />
      <div className="catalogue-toolbar">
        <label className="search-field"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Référence, gamme ou application…" /></label>
        <div className="filter-chips" aria-label="Filtrer le catalogue">
          {[["all", "Toutes"], ...voltages.map((value) => [String(value), `${value} V`]), ["available", "Disponible"]].map(([key, label]) => (
            <button type="button" key={key} className={filter === key ? "active" : ""} onClick={() => setFilter(key)}>{label}</button>
          ))}
        </div>
      </div>
      <div className="catalogue-grid">{filtered.map((item) => (
        <button type="button" className="product-card" key={item.id} onClick={() => onSelect(item)} aria-label={`Ouvrir la fiche ${item.reference}`}>
          <div className="product-visual"><span className="product-series">{item.name.includes("Compact") ? "C" : item.name.includes("Heavy") ? "H" : "P"}</span><div className="drive-unit"><b>VARIA</b><small>DRIVE</small><div>{item.voltageV}V</div><i /><i /><i /></div><StatusProduct status={item.status} /></div>
          <div className="product-body"><span className="product-ref">{item.reference}</span><h2>{item.name}</h2><div className="product-specs"><div><small>Puissance</small><strong>{formatNumber(item.powerKw, 1)} kW</strong></div><div><small>Tension</small><strong>{item.voltageV} V</strong></div><div><small>Courant</small><strong>{item.currentA} A</strong></div><div><small>Protection</small><strong>{item.ipRating}</strong></div></div><div className="tags">{item.protocols.slice(0, 2).map((protocol) => <span key={protocol}>{protocol}</span>)}</div><span className="product-link">Voir la fiche complète <span>→</span></span></div>
        </button>
      ))}</div>
      {!filtered.length && <div className="empty-state card"><span>⌕</span><strong>Aucune solution ne correspond</strong><p>Modifiez la recherche ou transmettez votre besoin exact pour qualification.</p></div>}
      <div className="catalogue-note"><span>i</span><p><strong>Vous ne trouvez pas la puissance recherchée ?</strong> Créez votre demande avec les valeurs exactes de votre moteur. VARIATECH qualifiera la solution adaptée, même si elle n’est pas encore publiée au catalogue.</p></div>
    </>
  );
}
