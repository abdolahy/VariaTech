"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useHydrated } from "../hooks/use-hydrated";
import { CompanyLogo } from "./company-logo";

export function EntitySignupScreen() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [entity, setEntity] = useState("");
  const [functionTitle, setFunctionTitle] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const formDisabled = !hydrated || submitting;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || !entity.trim()) return setError("Renseignez votre nom, votre email et votre entité.");
    if (password !== passwordConfirmation) return setError("Les deux mots de passe ne correspondent pas.");

    setSubmitting(true);
    try {
      const response = await fetch("/api/signup", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", "x-varia-request": "1" },
        body: JSON.stringify({ fullName: name.trim(), email: email.trim().toLowerCase(), entity: entity.trim(), functionTitle: functionTitle.trim(), phone: phone.trim(), password }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error ?? "Inscription indisponible.");
      }
      const sessionResponse = await fetch("/api/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", "x-varia-request": "1" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      if (sessionResponse.ok) {
        router.push("/portal");
        return;
      }
      setSubmitted(true);
    } catch (submitError) {
      setSubmitting(false);
      setError(submitError instanceof Error ? submitError.message : "Impossible d’envoyer la demande pour le moment.");
    }
  }

  return (
    <main className="entity-auth-page">
      <section className="entity-auth-intro">
        <Link href="/" className="entity-auth-logo-link" aria-label="Retour à l’accueil"><CompanyLogo className="entity-auth-logo" priority /></Link>
        <div><span>VARIA DRIVE</span><h2>Rejoignez le portail<br />de qualification VFD.</h2><p>Votre rattachement est vérifié avant toute ouverture d’accès aux données industrielles.</p></div>
        <small>ENGINEERED FOR INDUSTRY</small>
      </section>
      <section className="entity-auth-card">
        {submitted ? <div className="entity-auth-success" role="status">
          <span>INSCRIPTION TERMINÉE</span>
          <div className="entity-auth-success-mark" aria-hidden="true">✓</div>
          <h1>Votre compte est créé.</h1>
          <p>Votre compte VARIA Drive est actif. Votre mot de passe est protégé par un dérivé cryptographique et n’est jamais stocké en clair.</p>
          <button type="button" className="entity-auth-primary" onClick={() => router.push("/login")}>Se connecter <span aria-hidden="true">→</span></button>
        </div> : <>
          <header>
            <span>INSCRIPTION · PORTAIL ENTITÉ</span>
            <h1>Créer votre compte</h1>
            <p>Renseignez vos coordonnées professionnelles pour ouvrir votre espace VARIA Drive.</p>
          </header>

          <form onSubmit={submit} className="entity-auth-form entity-auth-grid">
            <label><span>Nom complet</span><input disabled={formDisabled} value={name} onChange={(event) => setName(event.target.value)} placeholder="Youssef El Amrani" autoComplete="name" required /></label>
            <label><span>Email professionnel</span><input disabled={formDisabled} type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="prenom.nom@ocpgroup.ma" autoComplete="email" required /></label>
            <label><span>Entité</span><input disabled={formDisabled} value={entity} onChange={(event) => setEntity(event.target.value)} placeholder="OCP — Laverie" required /></label>
            <label><span>Fonction</span><input disabled={formDisabled} value={functionTitle} onChange={(event) => setFunctionTitle(event.target.value)} placeholder="Responsable maintenance" autoComplete="organization-title" /></label>
            <label className="entity-auth-full"><span>Téléphone <small>— facultatif</small></span><input disabled={formDisabled} type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+212 6 00 00 00 00" autoComplete="tel" /></label>
            <label><span>Mot de passe</span><input disabled={formDisabled} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={14} maxLength={128} required /></label>
            <label><span>Confirmer le mot de passe</span><input disabled={formDisabled} type="password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} autoComplete="new-password" minLength={14} maxLength={128} required /></label>
            <p className="entity-auth-hint entity-auth-full">14 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial.</p>
            {error && <p className="entity-auth-error entity-auth-full" role="alert">{error}</p>}
            <button className="entity-auth-primary entity-auth-full" disabled={formDisabled}>{submitting ? "Création…" : <>Créer mon compte <span aria-hidden="true">→</span></>}</button>
          </form>

          <p className="entity-auth-switch">Déjà autorisé ? <Link href="/login">Se connecter</Link></p>
        </>}
      </section>
    </main>
  );
}
