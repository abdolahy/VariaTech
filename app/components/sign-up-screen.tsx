"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export function SignUpScreen() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const response = await fetch("/api/access-requests", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", "x-varia-request": "1" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "La demande d’accès n’a pas pu être enregistrée.");
      setDone(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "La demande d’accès n’a pas pu être enregistrée.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page industrial-auth">
      <section className="auth-brand-panel">
        <Link href="/" className="auth-wordmark"><span>VARIA</span> DRIVE</Link>
        <div className="auth-brand-copy">
          <span className="auth-overline">ACCÈS INTERNE</span>
          <h1>Demander un accès à VARIA Drive.</h1>
          <p>Les comptes de la plateforme sont contrôlés par VARIATECH. Une demande d’accès doit être validée avant activation.</p>
        </div>
        <small>Aucune création de compte automatique.</small>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          {done ? (
            <div className="auth-success">
              <span>DEMANDE ENREGISTRÉE</span>
              <h2>Votre demande a été transmise.</h2>
              <p>VARIATECH pourra vérifier votre identité, votre entité et votre besoin d’accès avant activation du compte.</p>
              <Link className="auth-submit button-link" href="/signin">Retour à la connexion</Link>
            </div>
          ) : (
            <>
              <div className="auth-heading">
                <span>DEMANDE D’ACCÈS</span>
                <h2>Informations professionnelles</h2>
                <p>Renseignez les informations utilisées par VARIATECH pour rattacher votre futur compte à la bonne entité.</p>
              </div>
              <form onSubmit={submit} className="auth-form auth-grid-form">
                <label><span>Nom complet</span><input name="fullName" required minLength={3} autoComplete="name" /></label>
                <label><span>Email professionnel</span><input name="email" type="email" required placeholder="prenom.nom@ocp.ma" autoComplete="email" /></label>
                <label><span>Entité</span><input name="entity" required placeholder="Ex. Laverie, Maroc Phosphore…" /></label>
                <label><span>Fonction</span><input name="functionTitle" placeholder="Ex. Responsable maintenance" /></label>
                <label><span>Téléphone</span><input name="phone" type="tel" autoComplete="tel" /></label>
                {error && <p className="auth-error auth-full" role="alert">{error}</p>}
                <button className="auth-submit auth-full" disabled={busy}>{busy ? "Envoi…" : "Envoyer la demande d’accès"}</button>
              </form>
              <div className="auth-footer-note"><span>Vous avez déjà un compte ?</span><Link href="/signin">Se connecter</Link></div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
