"use client";

import { FormEvent, useState } from "react";
import type { NewVfdRequest, SessionUser } from "../../../../lib/types";
import { CONTROL_MODES, formatControlModes, selectedControlModes } from "../../../../lib/types";
import { apiRequest } from "../client/api";
import { useModal } from "../hooks/use-modal";
import { formatNumber } from "../lib/format";
import { blankRequest } from "../lib/request-defaults";


function FormStep({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <section className="form-step">
      <div className="form-step-head">
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function NumberField({
  label,
  unit,
  value,
  min = 0,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  min?: number;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <div className="number-input">
        <input
          type="number"
          min={min}
          step="any"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          inputMode="decimal"
        />
        <span>{unit}</span>
      </div>
    </Field>
  );
}

function CheckboxGroup({
  title,
  values,
  selected,
  onToggle,
}: {
  title: string;
  values: string[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className="checkbox-group">
      <span>{title}</span>
      <div>
        {values.map((value) => (
          <label key={value}>
            <input
              type="checkbox"
              checked={selected.includes(value)}
              onChange={() => onToggle(value)}
            />
            <i aria-hidden="true">✓</i>
            {value}
          </label>
        ))}
      </div>
    </div>
  );
}

function StepComment({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="step-comment-field">
      <span>
        {label} <small>Facultatif</small>
      </span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={1_500}
        rows={3}
        placeholder={placeholder}
      />
      <b>{value.length} / 1 500</b>
    </label>
  );
}

export function RequestWizard({
  user,
  onClose,
  onSubmit,
}: {
  user: SessionUser;
  onClose: () => void;
  onSubmit: (request: NewVfdRequest, submissionId: string) => Promise<boolean>;
}) {
  useModal(onClose);
  const [step, setStep] = useState(1);
  const [submissionId] = useState(() => crypto.randomUUID());
  const [data, setData] = useState<NewVfdRequest>({
    ...blankRequest,
    entity: user.entity,
    email: user.email,
    requesterName: user.name,
  });
  const [file, setFile] = useState<File | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const steps = ["Besoin", "Moteur", "VFD", "Commande", "Installation"];

  function field<K extends keyof NewVfdRequest>(
    key: K,
    value: NewVfdRequest[K],
  ) {
    setData((current) => ({ ...current, [key]: value }));
  }
  function numeric(key: keyof NewVfdRequest, value: string) {
    field(key, (value === "" ? 0 : Number(value)) as never);
  }
  function toggleOption(value: string) {
    field(
      "options",
      data.options.includes(value)
        ? data.options.filter((item) => item !== value)
        : [...data.options, value],
    );
  }
  function validateCurrent() {
    if (
      step === 1 &&
      (!data.entity ||
        !data.requesterName ||
        !data.email ||
        !data.equipmentTag ||
        !data.equipmentName)
    )
      return "Renseignez tous les champs obligatoires de l'identification.";
    if (
      step === 2 &&
      (!(data.motorPowerKw > 0) ||
        !(data.nominalVoltageV > 0) ||
        !(data.nominalCurrentA > 0))
    )
      return "Puissance, tension et courant moteur doivent être supérieurs à zéro.";
    if (step === 2 && !file)
      return "Ajoutez la photo obligatoire de la plaque signalétique.";
    if (
      step === 3 &&
      (!(data.supplyVoltageV > 0) ||
        !(data.outputVoltageV > 0) ||
        !(data.requiredCurrentA > 0) ||
        !data.network.trim())
    )
      return "Renseignez les tensions d’alimentation et de sortie, le courant requis et le réseau.";
    if (step === 3 && data.minOutputFrequencyHz >= data.maxOutputFrequencyHz)
      return "La fréquence minimale doit être inférieure à la fréquence maximale.";
    if (step === 4 && !selectedControlModes(data.controlMode).length)
      return "Sélectionnez au moins un mode de commande.";
    if (step === 5 && (!data.desiredDate || !(data.quantity > 0)))
      return "Renseignez la quantité et la date souhaitée.";
    if (step === 5 && data.desiredDate < new Date().toISOString().slice(0, 10))
      return "La date souhaitée ne peut pas être antérieure à aujourd’hui.";
    if (step === 5 && !/^IP[0-6][0-9]K?$/i.test(data.ipRating))
      return "Saisissez un indice de protection valide, par exemple IP54.";
    if (step === 5 && extraFiles.length > 11)
      return "Vous pouvez ajouter jusqu’à 11 documents en plus de la plaque signalétique.";
    return "";
  }
  function next() {
    const message = validateCurrent();
    if (message) return setError(message);
    setError("");
    setStep((current) => Math.min(5, current + 1));
  }
  async function submit() {
    const message = validateCurrent();
    if (message) return setError(message);
    if (step !== 5) return;
    setSubmitting(true);
    setError("");
    const documentIds: number[] = [];
    try {
      const files = file ? [file, ...extraFiles] : extraFiles;
      if (files.some((attachment) => attachment.size > 8 * 1024 * 1024))
        throw new Error(
          "Chaque fichier doit avoir une taille inférieure ou égale à 8 Mo.",
        );
      for (const attachment of files) {
        const body = new FormData();
        body.append("file", attachment);
        const uploaded = await apiRequest<{
          document: { id: number; filename: string };
        }>("/api/uploads", { method: "POST", body });
        documentIds.push(uploaded.document.id);
      }
      const repeated = await onSubmit({ ...data, documentIds }, submissionId);
      if (repeated && documentIds.length)
        await apiRequest("/api/uploads", {
          method: "DELETE",
          body: JSON.stringify({ ids: documentIds }),
        }).catch(() => undefined);
    } catch (submitError) {
      if (documentIds.length)
        await apiRequest("/api/uploads", {
          method: "DELETE",
          body: JSON.stringify({ ids: documentIds }),
        }).catch(() => undefined);
      setError(
        submitError instanceof Error
          ? submitError.message
          : "La demande n’a pas pu être transmise.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop wizard-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-title"
    >
      <form
        className="wizard"
        onSubmit={(event: FormEvent) => event.preventDefault()}
      >
        <header className="wizard-head">
          <div>
            <span className="eyebrow">NOUVEAU RECENSEMENT</span>
            <h2 id="wizard-title">Demande de variateur de vitesse</h2>
            <p>Les valeurs sont saisies librement selon votre installation.</p>
          </div>
          <button
            type="button"
            className="close-button"
            onClick={onClose}
            aria-label="Fermer"
          >
            ×
          </button>
        </header>
        <div className="wizard-progress">
          {steps.map((label, index) => (
            <button
              type="button"
              key={label}
              disabled={index + 1 > step}
              className={
                step === index + 1 ? "active" : step > index + 1 ? "done" : ""
              }
              onClick={() => setStep(index + 1)}
            >
              <span>{step > index + 1 ? "✓" : index + 1}</span>
              <b>{label}</b>
            </button>
          ))}
        </div>
        <div className="wizard-content">
          {step === 1 && (
            <FormStep
              title="Identification du besoin"
              text="Localisez précisément l’équipement et son demandeur."
            >
              <div className="form-grid">
                <Field label="Site *">
                  <input
                    value={data.site}
                    onChange={(e) => field("site", e.target.value)}
                  />
                </Field>
                <Field label="Entité">
                  <input value={data.entity} readOnly aria-readonly="true" />
                </Field>
                <Field label="Atelier">
                  <input
                    value={data.workshop}
                    onChange={(e) => field("workshop", e.target.value)}
                    placeholder="Ex. Pompage eau de mer"
                  />
                </Field>
                <Field label="Unité">
                  <input
                    value={data.unit}
                    onChange={(e) => field("unit", e.target.value)}
                    placeholder="Ex. Station P-04"
                  />
                </Field>
                <Field label="Nom du demandeur *">
                  <input
                    value={data.requesterName}
                    onChange={(e) => field("requesterName", e.target.value)}
                  />
                </Field>
                <Field label="Fonction">
                  <input
                    value={data.requesterRole}
                    onChange={(e) => field("requesterRole", e.target.value)}
                  />
                </Field>
                <Field label="Email professionnel">
                  <input
                    type="email"
                    value={data.email}
                    readOnly
                    aria-readonly="true"
                  />
                </Field>
                <Field label="Téléphone">
                  <input
                    value={data.phone}
                    onChange={(e) => field("phone", e.target.value)}
                  />
                </Field>
                <Field label="Tag équipement *">
                  <input
                    value={data.equipmentTag}
                    onChange={(e) => field("equipmentTag", e.target.value)}
                    placeholder="Ex. P-4102-A"
                  />
                </Field>
                <Field label="Désignation *">
                  <input
                    value={data.equipmentName}
                    onChange={(e) => field("equipmentName", e.target.value)}
                  />
                </Field>
                <Field label="Application *">
                  <select
                    value={data.application}
                    onChange={(e) => field("application", e.target.value)}
                  >
                    {[
                      "Pompe",
                      "Ventilateur",
                      "Convoyeur",
                      "Compresseur",
                      "Agitateur",
                      "Scraper",
                      "Autre",
                    ].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Nature du besoin *">
                  <select
                    value={data.needType}
                    onChange={(e) => field("needType", e.target.value)}
                  >
                    {[
                      "Nouveau VFD",
                      "Remplacement d’un VFD existant",
                      "Retrofit",
                      "Remplacement pour obsolescence",
                      "Stock de sécurité",
                      "Amélioration énergétique",
                      "Autre",
                    ].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <StepComment
                label="Commentaire — besoin"
                value={data.needComment ?? ""}
                onChange={(value) => field("needComment", value)}
                placeholder="Contexte opérationnel, origine du besoin ou information utile…"
              />
            </FormStep>
          )}
          {step === 2 && (
            <FormStep
              title="Caractéristiques du moteur"
              text="Recopiez les valeurs exactes indiquées sur la plaque signalétique."
            >
              <div className="form-callout">
                <span>ϟ</span>
                <p>
                  <strong>Aucun palier de puissance n’est imposé.</strong>{" "}
                  Saisissez la valeur réelle, avec décimales si nécessaire.
                </p>
              </div>
              <div className="form-grid three">
                <NumberField
                  label="Puissance moteur *"
                  unit="kW"
                  value={data.motorPowerKw}
                  onChange={(v) => numeric("motorPowerKw", v)}
                />
                <NumberField
                  label="Tension nominale *"
                  unit="V"
                  value={data.nominalVoltageV}
                  onChange={(v) => numeric("nominalVoltageV", v)}
                />
                <NumberField
                  label="Courant nominal *"
                  unit="A"
                  value={data.nominalCurrentA}
                  onChange={(v) => numeric("nominalCurrentA", v)}
                />
                <NumberField
                  label="Fréquence"
                  unit="Hz"
                  value={data.frequencyHz}
                  onChange={(v) => numeric("frequencyHz", v)}
                />
                <NumberField
                  label="Vitesse nominale"
                  unit="tr/min"
                  value={data.speedRpm}
                  onChange={(v) => numeric("speedRpm", v)}
                />
                <NumberField
                  label="Nombre de moteurs"
                  unit="moteur(s)"
                  value={data.motorCount}
                  onChange={(v) => numeric("motorCount", v)}
                />
                <Field label="Type de moteur">
                  <select
                    value={data.motorType}
                    onChange={(e) => field("motorType", e.target.value)}
                  >
                    <option>Asynchrone</option>
                    <option>Synchrone</option>
                    <option>Moteur à aimants permanents</option>
                    <option>Autre</option>
                  </select>
                </Field>
              </div>
              <label className={`upload-zone ${file ? "has-file" : ""}`}>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                <span>{file ? "✓" : "⇧"}</span>
                <div>
                  <strong>
                    {file ? file.name : "Photo de la plaque signalétique *"}
                  </strong>
                  <small>
                    {file
                      ? `${formatNumber(file.size / 1024, 1)} Ko — prêt à envoyer`
                      : "JPG, PNG, WEBP ou PDF · 8 Mo maximum"}
                  </small>
                </div>
                <b>{file ? "Modifier" : "Choisir un fichier"}</b>
              </label>
              <StepComment
                label="Commentaire — moteur"
                value={data.motorComment ?? ""}
                onChange={(value) => field("motorComment", value)}
                placeholder="Précisions sur la plaque, le fonctionnement ou le moteur existant…"
              />
            </FormStep>
          )}
          {step === 3 && (
            <FormStep
              title="Spécifications électriques du VFD"
              text="Définissez précisément le réseau, les performances et les options de protection."
            >
              <div className="form-grid three">
                <NumberField
                  label="Tension d’alimentation *"
                  unit="V"
                  value={data.supplyVoltageV}
                  onChange={(v) => numeric("supplyVoltageV", v)}
                />
                <NumberField
                  label="Tension de sortie"
                  unit="V"
                  value={data.outputVoltageV}
                  onChange={(v) => numeric("outputVoltageV", v)}
                />
                <NumberField
                  label="Courant requis *"
                  unit="A"
                  value={data.requiredCurrentA}
                  onChange={(v) => numeric("requiredCurrentA", v)}
                />
                <NumberField
                  label="Fréquence minimale"
                  unit="Hz"
                  value={data.minOutputFrequencyHz}
                  onChange={(v) => numeric("minOutputFrequencyHz", v)}
                />
                <NumberField
                  label="Fréquence maximale"
                  unit="Hz"
                  value={data.maxOutputFrequencyHz}
                  onChange={(v) => numeric("maxOutputFrequencyHz", v)}
                />
                <NumberField
                  label="Surcharge requise"
                  unit="%"
                  value={data.overloadPercent}
                  onChange={(v) => numeric("overloadPercent", v)}
                />
                <Field label="Réseau">
                  <input
                    value={data.network}
                    onChange={(e) => field("network", e.target.value)}
                    placeholder="Ex. 690 V IT"
                  />
                </Field>
                <Field label="Régime de neutre">
                  <input
                    value={data.neutralSystem ?? ""}
                    onChange={(e) => field("neutralSystem", e.target.value)}
                    placeholder="Ex. IT, TN-S"
                  />
                </Field>
                <NumberField
                  label="Longueur câble moteur"
                  unit="m"
                  value={data.motorCableLengthM ?? 0}
                  onChange={(v) => numeric("motorCableLengthM", v)}
                />
              </div>
              <CheckboxGroup
                title="Équipements et filtres requis"
                values={[
                  "Transformateur",
                  "Bypass",
                  "Résistance de freinage",
                  "Unité de freinage",
                  "Réactance réseau",
                  "Filtre CEM",
                  "Filtre harmonique",
                  "Filtre dV/dt",
                  "Filtre sinus",
                ]}
                selected={data.options}
                onToggle={toggleOption}
              />
              <StepComment
                label="Commentaire — VFD"
                value={data.vfdComment ?? ""}
                onChange={(value) => field("vfdComment", value)}
                placeholder="Contraintes électriques, protections ou comportement attendu…"
              />
            </FormStep>
          )}
          {step === 4 && (
            <FormStep
              title="Commande & communication"
              text="Précisez le mode de pilotage et l’intégration à l’automatisme existant."
            >
              <CheckboxGroup
                title="Mode de commande — vous pouvez en sélectionner plusieurs"
                values={[...CONTROL_MODES]}
                selected={selectedControlModes(data.controlMode)}
                onToggle={(value) => {
                  const current = selectedControlModes(data.controlMode);
                  const next = current.includes(value)
                    ? current.filter((item) => item !== value)
                    : [...current, value];
                  field("controlMode", formatControlModes(next));
                }}
              />
              <div className="form-grid">
                <Field label="Commande locale ou distante">
                  <select
                    value={data.commandLocation}
                    onChange={(e) => field("commandLocation", e.target.value)}
                  >
                    <option>Locale</option>
                    <option>Distante</option>
                  </select>
                </Field>
                <Field label="Protocole">
                  <select
                    value={data.protocol}
                    onChange={(e) => field("protocol", e.target.value)}
                  >
                    {[
                      "Modbus RTU",
                      "Modbus TCP",
                      "Profibus",
                      "Profinet",
                      "Ethernet/IP",
                      "Autre",
                    ].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </Field>
                <Field label="DCS ou automate associé">
                  <input
                    value={data.dcsController ?? ""}
                    onChange={(e) => field("dcsController", e.target.value)}
                    placeholder="Ex. Siemens S7-1500 / PCS 7"
                  />
                </Field>
              </div>
              <CheckboxGroup
                title="Signaux et retours nécessaires"
                values={[
                  "Marche / arrêt",
                  "Arrêt d’urgence",
                  "Consigne 4–20 mA",
                  "Consigne 0–10 V",
                  "Retour vitesse",
                  "Retour courant",
                  "Entrées / sorties TOR",
                  "Entrées / sorties analogiques",
                ]}
                selected={data.options}
                onToggle={toggleOption}
              />
              <StepComment
                label="Commentaire — commande"
                value={data.commandComment ?? ""}
                onChange={(value) => field("commandComment", value)}
                placeholder="Séquences, interverrouillages, supervision ou échanges automate…"
              />
            </FormStep>
          )}
          {step === 5 && (
            <FormStep
              title="Installation & exploitation"
              text="Finalisez les contraintes de site, l’échéance et les services attendus."
            >
              <div className="form-grid three">
                <Field label="Type d’installation">
                  <select
                    value={data.installation}
                    onChange={(e) => field("installation", e.target.value)}
                  >
                    <option>Intérieure — armoire</option>
                    <option>Intérieure — coffret</option>
                    <option>Extérieure — armoire</option>
                    <option>Extérieure — coffret</option>
                  </select>
                </Field>
                <NumberField
                  label="Température ambiante"
                  unit="°C"
                  min={-50}
                  value={data.ambientTemperatureC}
                  onChange={(v) => numeric("ambientTemperatureC", v)}
                />
                <NumberField
                  label="Altitude"
                  unit="m"
                  min={-500}
                  value={data.altitudeM}
                  onChange={(v) => numeric("altitudeM", v)}
                />
                <NumberField
                  label="Humidité ambiante"
                  unit="%"
                  value={data.ambientHumidityPercent ?? 0}
                  onChange={(v) => numeric("ambientHumidityPercent", v)}
                />
                <Field label="Indice de protection">
                  <input
                    value={data.ipRating}
                    onChange={(e) =>
                      field("ipRating", e.target.value.toUpperCase())
                    }
                    placeholder="Ex. IP55"
                  />
                </Field>
                <Field label="Dimensions disponibles">
                  <input
                    value={data.availableDimensions ?? ""}
                    onChange={(e) =>
                      field("availableDimensions", e.target.value)
                    }
                    placeholder="L × H × P en mm"
                  />
                </Field>
                <NumberField
                  label="Quantité demandée *"
                  unit="VFD"
                  value={data.quantity}
                  onChange={(v) => numeric("quantity", v)}
                />
                <Field label="Niveau de criticité">
                  <select
                    value={data.criticality}
                    onChange={(e) =>
                      field(
                        "criticality",
                        e.target.value as NewVfdRequest["criticality"],
                      )
                    }
                  >
                    <option>Faible</option>
                    <option>Moyenne</option>
                    <option>Haute</option>
                    <option>Critique</option>
                  </select>
                </Field>
                <Field label="Date souhaitée *">
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={data.desiredDate}
                    onChange={(e) => field("desiredDate", e.target.value)}
                  />
                </Field>
                <Field label="État de l’équipement">
                  <select
                    value={data.equipmentState ?? "En service"}
                    onChange={(e) => field("equipmentState", e.target.value)}
                  >
                    <option>En service</option>
                    <option>À l’arrêt</option>
                  </select>
                </Field>
              </div>
              <CheckboxGroup
                title="Contraintes et services associés"
                values={[
                  "Présence de poussière",
                  "Environnement corrosif",
                  "Refroidissement renforcé",
                  "Arrêt possible pour installation",
                  "Schémas électriques disponibles",
                  "Mise en service",
                  "Formation",
                  "Pièces de rechange",
                ]}
                selected={[
                  ...data.options,
                  ...(data.shutdownPossible
                    ? ["Arrêt possible pour installation"]
                    : []),
                  ...(data.electricalDiagrams
                    ? ["Schémas électriques disponibles"]
                    : []),
                  ...(data.commissioning ? ["Mise en service"] : []),
                  ...(data.training ? ["Formation"] : []),
                  ...(data.spareParts ? ["Pièces de rechange"] : []),
                ]}
                onToggle={(value) =>
                  value === "Arrêt possible pour installation"
                    ? field("shutdownPossible", !data.shutdownPossible)
                    : value === "Schémas électriques disponibles"
                      ? field("electricalDiagrams", !data.electricalDiagrams)
                      : value === "Mise en service"
                        ? field("commissioning", !data.commissioning)
                        : value === "Formation"
                          ? field("training", !data.training)
                          : value === "Pièces de rechange"
                            ? field("spareParts", !data.spareParts)
                            : toggleOption(value)
                }
              />
              <label className="upload-zone optional-upload">
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) =>
                    setExtraFiles(Array.from(e.target.files ?? []))
                  }
                />
                <span>{extraFiles.length ? "✓" : "＋"}</span>
                <div>
                  <strong>
                    {extraFiles.length
                      ? `${extraFiles.length} document(s) complémentaire(s)`
                      : "Photos de l’installation et schémas"}
                  </strong>
                  <small>
                    Pièces jointes facultatives · 8 Mo maximum par fichier
                  </small>
                </div>
                <b>{extraFiles.length ? "Modifier" : "Ajouter"}</b>
              </label>
              <Field label="Commentaires complémentaires">
                <textarea
                  value={data.comments}
                  onChange={(e) => field("comments", e.target.value)}
                  rows={3}
                  placeholder="Contraintes d’arrêt, dimensions disponibles, régime de neutre, DCS associé…"
                />
              </Field>
            </FormStep>
          )}
          {step === 5 && (
            <StepComment
              label="Commentaire — installation"
              value={data.installationComment ?? ""}
              onChange={(value) => field("installationComment", value)}
              placeholder="Accès, environnement, montage, arrêt ou conditions d’intervention…"
            />
          )}
          {error && <div className="form-error">! {error}</div>}
        </div>
        <footer className="wizard-footer">
          <span>Étape {step} sur 5</span>
          <div>
            {step > 1 && (
              <button
                type="button"
                className="outline-button"
                onClick={() => {
                  setError("");
                  setStep(step - 1);
                }}
              >
                ← Précédent
              </button>
            )}
            {step < 5 ? (
              <button type="button" className="primary" onClick={next}>
                Continuer →
              </button>
            ) : (
              <button
                type="button"
                className="primary"
                disabled={submitting}
                onClick={() => void submit()}
              >
                {submitting ? "Envoi en cours…" : "Soumettre la demande"}
              </button>
            )}
          </div>
        </footer>
      </form>
    </div>
  );
}
