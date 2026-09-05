"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { CatalogueItem } from "../../lib/types";

function formatPower(value: number) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(value);
}

export function PublicCatalogue({ items }: { items: CatalogueItem[] }) {
  const [application, setApplication] = useState("Toutes");
  const [voltage, setVoltage] = useState("Toutes");
  const [query, setQuery] = useState("");
  const [selectedReference, setSelectedReference] = useState(items[0]?.reference ?? "");

  const applications = useMemo(
    () => [...new Set(items.flatMap((item) => item.applications))].sort((a, b) => a.localeCompare(b, "fr")),
    [items],
  );
  const voltages = useMemo(
    () => [...new Set(items.map((item) => item.voltageV))].sort((a, b) => a - b),
    [items],
  );
  const filtered = items.filter((item) => {
    const searchable = `${item.name} ${item.reference} ${item.applications.join(" ")} ${item.protocols.join(" ")}`.toLowerCase();
    return (application === "Toutes" || item.applications.includes(application))
      && (voltage === "Toutes" || item.voltageV === Number(voltage))
      && searchable.includes(query.trim().toLowerCase());
  });
  const selected = filtered.find((item) => item.reference === selectedReference) ?? filtered[0];

  return (
    <div className="vd-catalogue-explorer">
      <div className="vd-catalogue-controls" aria-label="Filtres du catalogue public">
        <label>
          <span>Application</span>
          <select value={application} onChange={(event) => setApplication(event.target.value)}>
            <option>Toutes</option>
            {applications.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label>
          <span>Tension réseau</span>
          <select value={voltage} onChange={(event) => setVoltage(event.target.value)}>
            <option>Toutes</option>
            {voltages.map((value) => <option key={value} value={value}>{value} V</option>)}
          </select>
        </label>
        <label className="vd-catalogue-search">
          <span>Recherche</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Gamme, référence, protocole…" />
        </label>
        <button type="button" onClick={() => { setApplication("Toutes"); setVoltage("Toutes"); setQuery(""); }}>Réinitialiser</button>
      </div>

      {selected ? <div className="vd-catalogue-layout">
        <div className="vd-public-products" aria-label={`${filtered.length} solutions affichées`}>
          {filtered.map((item) => (
            <button
              type="button"
              key={item.reference}
              className={item.reference === selected.reference ? "selected" : ""}
              onClick={() => setSelectedReference(item.reference)}
              aria-pressed={item.reference === selected.reference}
            >
              <span className="vd-product-monogram" aria-hidden="true">{item.name.includes("Compact") ? "C" : item.name.includes("Heavy") ? "H" : "P"}</span>
              <span className="vd-product-summary">
                <small>{item.reference}</small>
                <strong>{item.name}</strong>
                <span>{formatPower(item.powerKw)} kW · {item.voltageV} V · {item.currentA} A</span>
              </span>
              <span className={`vd-public-status ${item.status === "Disponible" ? "available" : ""}`}>{item.status}</span>
            </button>
          ))}
        </div>

        <article className="vd-product-focus" aria-live="polite">
          <div className="vd-focus-topline"><span>FICHE PUBLIQUE</span><strong>{selected.reference}</strong></div>
          <div className="vd-focus-heading">
            <div className="vd-focus-drive" aria-hidden="true"><b>VARIA</b><span>DRIVE</span><strong>{selected.voltageV}<small>V</small></strong></div>
            <div><p>{selected.status}</p><h3>{selected.name}</h3><span>Une base de pré-sélection à confirmer avec vos conditions réelles d’exploitation.</span></div>
          </div>
          <dl>
            <div><dt>Puissance</dt><dd>{formatPower(selected.powerKw)} kW</dd></div>
            <div><dt>Courant</dt><dd>{selected.currentA} A</dd></div>
            <div><dt>Surcharge</dt><dd>{selected.overloadPercent} %</dd></div>
            <div><dt>Protection</dt><dd>{selected.ipRating}</dd></div>
          </dl>
          <div className="vd-focus-block"><span>Applications</span><p>{selected.applications.join(" · ")}</p></div>
          <div className="vd-focus-block"><span>Communication</span><p>{selected.protocols.join(" · ")}</p></div>
          <div className="vd-focus-actions">
            <Link href="/signup">Déclarer un besoin similaire <span aria-hidden="true">→</span></Link>
            <small>La solution finale est validée après étude de vos données moteur, réseau et installation.</small>
          </div>
        </article>
      </div> : <div className="vd-public-empty">
        <strong>Aucune référence publiée ne correspond à ces filtres.</strong>
        <p>Votre puissance exacte peut tout de même être qualifiée par VARIATECH.</p>
        <Link href="/signup">Créer une demande <span aria-hidden="true">→</span></Link>
      </div>}
    </div>
  );
}
