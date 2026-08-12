"use client";

import { useState } from "react";
import type { CatalogueItem } from "../../../../lib/types";
import { exportProductPdf } from "../client/exports";
import { useModal } from "../hooks/use-modal";
import { formatNumber } from "../lib/format";
import { StatusProduct } from "./catalogue-view";

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="detail-section"><h3>{title}</h3><div>{children}</div></section>;
}
function Detail({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return <div className="detail-item"><span>{label}</span><strong className={accent ? "accent" : ""}>{value}</strong></div>;
}

export function ProductPanel({ item, admin, onClose, onCreate }: {
  item: CatalogueItem;
  admin: boolean;
  onClose: () => void;
  onCreate?: () => void;
}) {
  useModal(onClose);
  const [exporting, setExporting] = useState(false);

  async function downloadDatasheet() {
    if (exporting) return;
    setExporting(true);
    try { await exportProductPdf(item, admin); } finally { setExporting(false); }
  }

  return (
    <div className="modal-backdrop panel-backdrop" role="dialog" aria-modal="true" aria-labelledby="product-panel-title">
      <aside className="detail-panel product-panel">
        <header><div><span className="eyebrow">FICHE PRODUIT</span><h2 id="product-panel-title">{item.reference}</h2><p>{item.name}</p></div><button className="close-button" onClick={onClose} aria-label="Fermer">×</button></header>
        <div className="product-panel-hero"><div className="drive-unit large"><b>VARIA</b><small>DRIVE</small><div>{item.voltageV}V</div><i /><i /><i /></div><div><StatusProduct status={item.status} /><h3>{item.powerKw} kW · {item.currentA} A</h3><p>Configuration destinée aux applications {item.applications.join(", ").toLowerCase()}.</p></div></div>
        <div className="detail-content">
          <DetailSection title="Caractéristiques nominales"><Detail label="Puissance" value={`${item.powerKw} kW`} accent /><Detail label="Tension" value={`${item.voltageV} V`} /><Detail label="Courant" value={`${item.currentA} A`} /><Detail label="Surcharge" value={`${item.overloadPercent}%`} /><Detail label="Protection" value={item.ipRating} /><Detail label="Protocoles" value={item.protocols.join(" · ")} /></DetailSection>
          <DetailSection title="Options disponibles">{item.options.map((option) => <span className="option-line" key={option}>✓ {option}</span>)}</DetailSection>
          <div className="documentation-note"><span>PDF</span><div><strong>Fiche produit VARIATECH</strong><small>Caractéristiques nominales, protocoles, applications et options.</small></div><button type="button" className="outline-button" disabled={exporting} onClick={downloadDatasheet}>{exporting ? "Préparation…" : "Télécharger"}</button></div>
          {admin && <section className="partner-box"><div className="partner-title"><span>CONFIDENTIEL</span><h3>Équivalence partenaire</h3></div><div className="partner-grid"><Detail label="Référence partenaire" value={item.partnerReference ?? "—"} /><Detail label="Modèle" value={item.partnerModel ?? "—"} /><Detail label="Coût achat" value={item.purchaseCost ? `${formatNumber(item.purchaseCost)} MAD` : "—"} /><Detail label="Délai" value={item.supplierLeadTime ?? "—"} /><Detail label="Garantie" value={item.warranty ?? "—"} /><Detail label="Intégration" value={item.integrationLevel ?? "—"} /></div></section>}
        </div>
        <footer><button className="outline-button" onClick={onClose}>Fermer</button>{admin ? <span className="read-only-note">Données internes VARIATECH</span> : onCreate ? <button className="primary" onClick={onCreate}>Créer un besoin associé</button> : null}</footer>
      </aside>
    </div>
  );
}
