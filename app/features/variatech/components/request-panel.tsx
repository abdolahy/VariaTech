"use client";

import { useState } from "react";
import type { RequestStatus, VfdRequest } from "../../../../lib/types";
import { REQUEST_STATUSES } from "../../../../lib/types";
import { downloadArchive } from "../client/api";
import { exportRequestPdf } from "../client/exports";
import { useModal } from "../hooks/use-modal";
import { formatDate, formatNumber } from "../lib/format";
import { FIELD_COMMENT_LABELS } from "../lib/field-comments";
import { StatusBadge } from "./request-table";

const adminWorkflowStatuses = REQUEST_STATUSES.filter(
  (status) => !["Brouillon", "Soumise", "Solution proposée"].includes(status),
);

function adminStatusLabel(status: RequestStatus) {
  if (status === "Brouillon" || status === "Soumise") return "À traiter";
  if (status === "Solution proposée") return "Qualification technique";
  return status;
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="detail-section">
      <h3>{title}</h3>
      <div>{children}</div>
    </section>
  );
}

function Detail({
  label,
  value,
  accent = false,
  wide = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
  wide?: boolean;
}) {
  return (
    <div className={`detail-item ${wide ? "wide" : ""}`}>
      <span>{label}</span>
      <strong className={accent ? "accent" : ""}>{value}</strong>
    </div>
  );
}

function yesNo(value?: boolean) {
  return value ? "Oui" : "Non";
}

export function RequestPanel({
  item,
  admin,
  onClose,
  onUpdate,
}: {
  item: VfdRequest;
  admin: boolean;
  onClose: () => void;
  onUpdate: (item: VfdRequest, status: RequestStatus) => Promise<boolean>;
}) {
  useModal(onClose);
  const [tab, setTab] = useState<"technical" | "documents" | "history">(
    "technical",
  );
  const [updating, setUpdating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [zipError, setZipError] = useState("");

  async function applyUpdate(status: RequestStatus) {
    if (updating) return;
    setUpdating(true);
    await onUpdate(item, status);
    setUpdating(false);
  }
  async function downloadPdf() {
    if (exporting) return;
    setExporting(true);
    try {
      await exportRequestPdf(item);
    } finally {
      setExporting(false);
    }
  }

  async function downloadZip() {
    if (zipping) return;
    setZipping(true);
    setZipError("");
    try {
      await downloadArchive({ reference: item.reference });
    } catch (error) {
      setZipError(error instanceof Error ? error.message : "Téléchargement ZIP impossible.");
    } finally {
      setZipping(false);
    }
  }

  const hiddenCurrentStatus = !adminWorkflowStatuses.includes(item.status);

  return (
    <div
      className="modal-backdrop panel-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-panel-title"
    >
      <aside className="detail-panel">
        <header>
          <div>
            <span className="eyebrow">
              {admin ? "DOSSIER TECHNIQUE" : "MA DEMANDE"}
            </span>
            <h2 id="request-panel-title">{item.reference}</h2>
            <p>
              {item.equipmentTag} · {item.equipmentName}
            </p>
          </div>
          <button
            className="close-button"
            onClick={onClose}
            aria-label="Fermer"
          >
            ×
          </button>
        </header>
        <div className="detail-summary">
          <StatusBadge status={item.status} admin={admin} />
          <span className={`criticality ${item.criticality.toLowerCase()}`}>
            {item.criticality}
          </span>
          <small>Mis à jour le {formatDate(item.updatedAt)}</small>
        </div>
        {admin && (
          <div className="admin-actions">
            <label>
              <span>Traitement de la demande</span>
              <select
                value={item.status}
                disabled={updating}
                onChange={(e) => applyUpdate(e.target.value as RequestStatus)}
              >
                {hiddenCurrentStatus && (
                  <option value={item.status}>
                    {adminStatusLabel(item.status)}
                  </option>
                )}
                {adminWorkflowStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            {updating && (
              <span className="inline-progress" role="status">
                <i /> Mise à jour…
              </span>
            )}
          </div>
        )}
        <div className="detail-tabs">
          <button
            className={tab === "technical" ? "active" : ""}
            onClick={() => setTab("technical")}
          >
            Spécifications
          </button>
          <button
            className={tab === "documents" ? "active" : ""}
            onClick={() => setTab("documents")}
          >
            Documents <span>{item.attachments.length}</span>
          </button>
          <button
            className={tab === "history" ? "active" : ""}
            onClick={() => setTab("history")}
          >
            Historique
          </button>
        </div>
        <div className="detail-content">
          {tab === "technical" && (
            <>
              <DetailSection title="Identification du besoin">
                <Detail label="Site" value={item.site} />
                <Detail label="Entité" value={item.entity} />
                <Detail
                  label="Atelier / unité"
                  value={
                    [item.workshop, item.unit].filter(Boolean).join(" · ") ||
                    "Non renseigné"
                  }
                />
                <Detail
                  label="Demandeur"
                  value={`${item.requesterName}${item.requesterRole ? ` — ${item.requesterRole}` : ""}`}
                />
                <Detail label="Email" value={item.email} />
                <Detail
                  label="Téléphone"
                  value={item.phone || "Non renseigné"}
                />
                <Detail label="Tag équipement" value={item.equipmentTag} />
                <Detail label="Désignation" value={item.equipmentName} />
                <Detail label="Application" value={item.application} />
                <Detail label="Nature du besoin" value={item.needType} />
                <Detail
                  label="Commentaire de l’étape"
                  value={item.needComment || "Aucun commentaire"}
                  wide
                />
              </DetailSection>

              <DetailSection title="Caractéristiques du moteur">
                <Detail
                  label="Puissance exacte"
                  value={`${formatNumber(item.motorPowerKw, 2)} kW`}
                  accent
                />
                <Detail
                  label="Tension nominale"
                  value={`${item.nominalVoltageV} V`}
                />
                <Detail
                  label="Courant nominal"
                  value={`${item.nominalCurrentA} A`}
                />
                <Detail label="Fréquence" value={`${item.frequencyHz} Hz`} />
                <Detail
                  label="Vitesse nominale"
                  value={`${item.speedRpm} tr/min`}
                />
                <Detail label="Type de moteur" value={item.motorType} />
                <Detail
                  label="Nombre de moteurs"
                  value={String(item.motorCount)}
                />
                <Detail
                  label="Commentaire de l’étape"
                  value={item.motorComment || "Aucun commentaire"}
                  wide
                />
              </DetailSection>

              <DetailSection title="Spécifications électriques du VFD">
                <Detail
                  label="Tension d’alimentation"
                  value={`${item.supplyVoltageV} V`}
                />
                <Detail
                  label="Tension de sortie"
                  value={`${item.outputVoltageV} V`}
                />
                <Detail
                  label="Courant requis"
                  value={`${item.requiredCurrentA} A`}
                />
                <Detail
                  label="Plage de fréquence"
                  value={`${item.minOutputFrequencyHz}–${item.maxOutputFrequencyHz} Hz`}
                />
                <Detail label="Réseau" value={item.network} />
                <Detail
                  label="Surcharge requise"
                  value={`${item.overloadPercent} %`}
                />
                <Detail
                  label="Régime de neutre"
                  value={item.neutralSystem || "Non renseigné"}
                />
                <Detail
                  label="Longueur câble moteur"
                  value={`${formatNumber(item.motorCableLengthM ?? 0, 1)} m`}
                />
                <Detail
                  label="Options / filtres"
                  value={item.options.join(" · ") || "Aucun"}
                  wide
                />
                <Detail
                  label="Commentaire de l’étape"
                  value={item.vfdComment || "Aucun commentaire"}
                  wide
                />
              </DetailSection>

              <DetailSection title="Commande & communication">
                <Detail label="Mode de commande" value={item.controlMode} />
                <Detail label="Commande" value={item.commandLocation} />
                <Detail label="Protocole" value={item.protocol} />
                <Detail
                  label="DCS / automate"
                  value={item.dcsController || "Non renseigné"}
                />
                <Detail
                  label="Commentaire de l’étape"
                  value={item.commandComment || "Aucun commentaire"}
                  wide
                />
              </DetailSection>

              <DetailSection title="Installation & exploitation">
                <Detail label="Configuration" value={item.installation} />
                <Detail
                  label="Température ambiante"
                  value={`${item.ambientTemperatureC} °C`}
                />
                <Detail label="Altitude" value={`${item.altitudeM} m`} />
                <Detail
                  label="Humidité"
                  value={`${item.ambientHumidityPercent ?? 0} %`}
                />
                <Detail label="Indice de protection" value={item.ipRating} />
                <Detail
                  label="Dimensions disponibles"
                  value={item.availableDimensions || "Non renseigné"}
                />
                <Detail
                  label="Quantité demandée"
                  value={`${item.quantity} VFD`}
                  accent
                />
                <Detail label="Criticité" value={item.criticality} />
                <Detail
                  label="Date souhaitée"
                  value={formatDate(item.desiredDate)}
                />
                <Detail
                  label="État équipement"
                  value={item.equipmentState || "Non renseigné"}
                />
                <Detail
                  label="Arrêt possible"
                  value={yesNo(item.shutdownPossible)}
                />
                <Detail
                  label="Schémas disponibles"
                  value={yesNo(item.electricalDiagrams)}
                />
                <Detail
                  label="Mise en service"
                  value={yesNo(item.commissioning)}
                />
                <Detail label="Formation" value={yesNo(item.training)} />
                <Detail
                  label="Pièces de rechange"
                  value={yesNo(item.spareParts)}
                />
                <Detail
                  label="Commentaire de l’étape"
                  value={item.installationComment || "Aucun commentaire"}
                  wide
                />
                <Detail
                  label="Commentaire général"
                  value={item.comments || "Aucun commentaire"}
                  wide
                />
              </DetailSection>
              {Object.keys(item.fieldComments ?? {}).length > 0 && <DetailSection title="Commentaires par champ">
                {Object.entries(item.fieldComments ?? {}).map(([key, value]) => <Detail key={key} label={FIELD_COMMENT_LABELS[key] ?? key} value={value} wide />)}
              </DetailSection>}
            </>
          )}
          {tab === "documents" && (
            <div className="document-list">
              {item.attachments.map((file) => (
                <div key={file}>
                  <span>
                    {file.toLowerCase().endsWith(".pdf") ? "PDF" : "IMG"}
                  </span>
                  <div>
                    <strong>{file}</strong>
                    <small>Pièce sécurisée rattachée à la demande</small>
                  </div>
                  <a
                    className="document-download"
                    href={`/api/uploads?reference=${encodeURIComponent(item.reference)}&filename=${encodeURIComponent(file)}`}
                    download
                  >
                    Télécharger
                  </a>
                </div>
              ))}
            </div>
          )}
          {tab === "history" && (
            <div className="history-list">
              {[
                ["Demande mise à jour", item.updatedAt],
                ["Spécifications transmises", item.createdAt],
                ["Demande créée", item.createdAt],
              ].map(([label, date], index) => (
                <div key={`${label}-${index}`}>
                  <i />
                  <span>
                    <strong>{label}</strong>
                    <small>{formatDate(date)}</small>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <footer>
          <button
            type="button"
            className="outline-button"
            disabled={exporting}
            onClick={downloadPdf}
          >
            <span className="button-code">PDF</span>
            {exporting ? "Préparation…" : "Télécharger la fiche"}
          </button>
          {admin ? (
            <>
              <button type="button" className="outline-button" disabled={zipping} onClick={() => void downloadZip()}>
                <span className="button-code">ZIP</span>
                {zipping ? "Préparation…" : "Télécharger cette commande"}
              </button>
              <button className="outline-button" disabled={updating} onClick={() => applyUpdate("Complément requis")}>Demander un complément</button>
              {zipError && <small className="export-error" role="alert">{zipError}</small>}
            </>
          ) : (
            <a
              className="primary button-link"
              href={`mailto:support@variatech.ma?subject=${encodeURIComponent(`Demande ${item.reference}`)}`}
            >
              Contacter VARIATECH
            </a>
          )}
        </footer>
      </aside>
    </div>
  );
}
