"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export function EntitySignupScreen() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const response = await fetch("/api/access-requests", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", "x-varia-request": "1" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Impossible d’enregistrer le compte.");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d’enregistrer le compte.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="entity-auth-page">
      <Link href="/" className="entity-auth-brand"><strong>VARIA</strong><span>DRIVE</span></Link>
      <section className="entity-auth-card">
        {done ? (
          <div className="entity-auth-success">
            <span>COMPTE ENREGISTRÉ</span>
            <h1>Votre demande d’accès est transmise.</h1>
            <p>Le compte sera activé après validation de l’entité et des droits d’accès.</p>
            <Link href="/login" className="entity-auth-primary">Retour à la connexion</Link>
          </div>
        ) : (
          <>
            <header><span>PORTAIL ENTITÉ</span><h1>Créer un compte</h1><p>Utilisez vos informations professionnelles pour demander l’accès au recensement VFD.</p></header>
            <form onSubmit={submit} className="entity-auth-form entity-auth-grid">
              <label><span>Nom complet</span><input name="fullName" required minLength={3} autoComplete="name" /></label>
              <label><span>Email professionnel</span><input name="email" type="email" required autoComplete="email" placeholder="prenom.nom@ocp.ma" /></label>
              <label><span>Entité</span><input name="entity" required placeholder="Ex. Maroc Phosphore" /></label>
              <label><span>Fonction</span><input name="functionTitle" placeholder="Ex. Responsable maintenance" /></label>
              <label className="entity-auth-full"><span>Téléphone</span><input name="phone" type="tel" autoComplete="tel" /></label>
              {error && <p className="entity-auth-error entity-auth-full" role="alert">{error}</p>}
              <button className="entity-auth-primary entity-auth-full" disabled={busy}>{busy ? "Création…" : "Créer le compte"}</button>
            </form>
            <p className="entity-auth-switch">Déjà inscrit ? <Link href="/login">Se connecter</Link></p>
          </>
        )}
      </section>
    </main>
  );
}
