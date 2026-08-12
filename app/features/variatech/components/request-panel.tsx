"use client";

import { useState } from "react";
import type { CatalogueItem, RequestStatus, VfdRequest } from "../../../../lib/types";
import { REQUEST_STATUSES } from "../../../../lib/types";
import { exportRequestPdf } from "../client/exports";
import { useModal } from "../hooks/use-modal";
import { formatDate, formatNumber } from "../lib/format";
import { StatusBadge } from "./request-table";

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="detail-section"><h3>{title}</h3><div>{children}</div></section>;
}

function Detail({ label, value, accent = false, wide = false }: { label: string; value: string; accent?: boolean; wide?: boolean }) {
  return <div className={`detail-item ${wide ? "wide" : ""}`}><span>{label}</span><strong className={accent ? "accent" : ""}>{value}</strong></div>;
}

export function RequestPanel({ item, admin, catalogue, onClose, onUpdate }: {
  item: VfdRequest;
  admin: boolean;
  catalogue: CatalogueItem[];
  onClose: () => void;
  onUpdate: (item: VfdRequest, status: RequestStatus, assignedProduct?: string) => Promise<boolean>;
}) {
  useModal(onClose);
  const [tab, setTab] = useState<"technical" | "documents" | "history">("technical");
  const [updating, setUpdating] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function applyUpdate(status: RequestStatus, assignedProduct?: string) {
    if (updating) return;
    setUpdating(true);
    await onUpdate(item, status, assignedProduct);
    setUpdating(false);
  }
  async function downloadPdf() {
    if (exporting) return;
    setExporting(true);
    try { await exportRequestPdf(item); } finally { setExporting(false); }
  }

  return (
    <div className="modal-backdrop panel-backdrop" role="dialog" aria-modal="true" aria-labelledby="request-panel-title">
      <aside className="detail-panel">
        <header><div><span className="eyebrow">{admin ? "DOSSIER TECHNIQUE" : "MA DEMANDE"}</span><h2 id="request-panel-title">{item.reference}</h2><p>{item.equipmentTag} · {item.equipmentName}</p></div><button className="close-button" onClick={onClose} aria-label="Fermer">×</button></header>
        <div className="detail-summary"><StatusBadge status={item.status} /><span className={`criticality ${item.criticality.toLowerCase()}`}>{item.criticality}</span><small>Mis à jour le {formatDate(item.updatedAt)}</small></div>
        {admin && <div className="admin-actions"><label><span>Étape du workflow</span><select value={item.status} disabled={updating} onChange={(e) => applyUpdate(e.target.value as RequestStatus)}>{REQUEST_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label><label><span>Solution VARIATECH</span><select value={item.assignedProduct ?? ""} disabled={updating} onChange={(e) => applyUpdate(e.target.value ? "Solution proposée" : "Qualification technique", e.target.value)}><option value="">À qualifier</option>{catalogue.map((product) => <option key={product.reference}>{product.reference}</option>)}</select></label>{updating && <span className="inline-progress" role="status"><i /> Mise à jour…</span>}</div>}
        <div className="detail-tabs"><button className={tab === "technical" ? "active" : ""} onClick={() => setTab("technical")}>Spécifications</button><button className={tab === "documents" ? "active" : ""} onClick={() => setTab("documents")}>Documents <span>{item.attachments.length}</span></button><button className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>Historique</button></div>
        <div className="detail-content">
          {tab === "technical" && <>
            <DetailSection title="Identification"><Detail label="Entité" value={item.entity} /><Detail label="Atelier / unité" value={`${item.workshop} · ${item.unit}`} /><Detail label="Demandeur" value={`${item.requesterName} — ${item.requesterRole}`} /><Detail label="Nature" value={item.needType} /></DetailSection>
            <DetailSection title="Moteur"><Detail label="Puissance exacte" value={`${formatNumber(item.motorPowerKw, 2)} kW`} accent /><Detail label="Tension / courant" value={`${item.nominalVoltageV} V · ${item.nominalCurrentA} A`} /><Detail label="Fréquence / vitesse" value={`${item.frequencyHz} Hz · ${item.speedRpm} tr/min`} /><Detail label="Type" value={item.motorType} /></DetailSection>
            <DetailSection title="VFD & commande"><Detail label="Alimentation" value={`${item.supplyVoltageV} V`} /><Detail label="Courant requis" value={`${item.requiredCurrentA} A`} /><Detail label="Plage fréquence" value={`${item.minOutputFrequencyHz}–${item.maxOutputFrequencyHz} Hz`} /><Detail label="Commande" value={item.controlMode} /><Detail label="Communication" value={item.protocol} /><Detail label="Options" value={item.options.join(" · ") || "Aucune"} wide /></DetailSection>
            <DetailSection title="Installation"><Detail label="Configuration" value={item.installation} /><Detail label="Ambiance" value={`${item.ambientTemperatureC} °C · ${item.altitudeM} m`} /><Detail label="Protection" value={item.ipRating} /><Detail label="Volume" value={`${item.quantity} VFD`} accent /></DetailSection>
            {admin && <section className="partner-box"><div className="partner-title"><span>CONFIDENTIEL</span><h3>Données partenaire industriel</h3></div><div className="partner-grid"><Detail label="Référence partenaire" value={item.partnerReference ?? "À définir"} /><Detail label="Modèle équivalent" value={item.partnerModel ?? "À définir"} /><Detail label="Coût d’achat indicatif" value={item.purchaseCost ? `${formatNumber(item.purchaseCost)} MAD` : "À consulter"} /><Detail label="Délai fournisseur" value={item.supplierLeadTime ?? "À consulter"} /><Detail label="Niveau d’intégration" value={item.integrationLevel ?? "À définir"} /><Detail label="Pièces de rechange" value={item.spareAvailability ?? "À confirmer"} /></div></section>}
          </>}
          {tab === "documents" && <div className="document-list">{item.attachments.map((file) => <div key={file}><span>{file.toLowerCase().endsWith(".pdf") ? "PDF" : "IMG"}</span><div><strong>{file}</strong><small>Pièce sécurisée rattachée à la demande</small></div><a className="document-download" href={`/api/uploads?reference=${encodeURIComponent(item.reference)}&filename=${encodeURIComponent(file)}`} download>Télécharger</a></div>)}</div>}
          {tab === "history" && <div className="history-list">{[["Demande mise à jour", item.updatedAt], ["Spécifications transmises", item.createdAt], ["Demande créée", item.createdAt]].map(([label, date], index) => <div key={`${label}-${index}`}><i /><span><strong>{label}</strong><small>{formatDate(date)}</small></span></div>)}</div>}
        </div>
        <footer><button type="button" className="outline-button" disabled={exporting} onClick={downloadPdf}><span className="button-code">PDF</span>{exporting ? "Préparation…" : "Télécharger la fiche"}</button>{admin ? <><button className="outline-button" disabled={updating} onClick={() => applyUpdate("Complément requis")}>Demander un complément</button><button className="primary" disabled={updating} onClick={() => applyUpdate("Validée")}>{updating ? "Mise à jour…" : "Valider les spécifications"}</button></> : <a className="primary button-link" href={`mailto:support@variatech.ma?subject=${encodeURIComponent(`Demande ${item.reference}`)}`}>Contacter VARIATECH</a>}</footer>
      </aside>
    </div>
  );
}
