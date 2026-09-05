"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useHydrated } from "../hooks/use-hydrated";
import { CompanyLogo } from "./company-logo";

export function SignInScreen() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", "x-varia-request": "1" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const body = await response.json().catch(() => ({})) as { error?: string; user?: { role: "entity" | "admin" } };
      if (!response.ok) throw new Error(body.error ?? "Connexion impossible.");
      router.push(body.user?.role === "admin" ? "/admin" : "/portal");
    } catch (loginError) {
      setError(loginError instanceof Error && loginError.message ? loginError.message : "Connexion impossible.");
      setBusy(false);
    }
  }

  return (
    <main className="entity-auth-page">
      <section className="entity-auth-intro">
        <Link href="/" className="entity-auth-logo-link" aria-label="Retour à l’accueil"><CompanyLogo className="entity-auth-logo" priority /></Link>
        <div><span>VARIA DRIVE</span><h2>La donnée technique,<br />au service de l’industrie.</h2><p>Déclarez vos besoins VFD, suivez leur traitement et retrouvez la solution proposée à votre entité.</p></div>
        <small>ENGINEERED FOR INDUSTRY</small>
      </section>
      <section className="entity-auth-card">
        <header>
          <span>CONNEXION · PORTAIL ENTITÉ</span>
          <h1>Se connecter</h1>
          <p>Utilisez votre adresse professionnelle @ocpgroup.ma et votre mot de passe VARIA Drive.</p>
        </header>

        <form onSubmit={submit} className="entity-auth-form">
          <label htmlFor="signin-email"><span>Adresse professionnelle</span><input id="signin-email" type="email" required disabled={!hydrated || busy} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="prenom.nom@ocpgroup.ma" autoComplete="email" /></label>
          <label htmlFor="signin-password"><span>Mot de passe</span><input id="signin-password" type="password" required disabled={!hydrated || busy} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" maxLength={128} /></label>
          {error && <p className="entity-auth-error" role="alert">{error}</p>}
          <button className="entity-auth-primary" disabled={!hydrated || busy}>{busy ? "Vérification…" : <>Continuer <span aria-hidden="true">→</span></>}</button>
        </form>

        <div className="entity-auth-security"><i aria-hidden="true">✓</i><span><strong>Connexion protégée</strong><small>Session d’entreprise et accès limité à votre entité.</small></span></div>
        <p className="entity-auth-switch">Vous n’avez pas encore de compte ? <Link href="/signup">S’inscrire</Link></p>
      </section>
    </main>
  );
}
