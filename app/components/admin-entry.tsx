"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { SessionUser } from "../../lib/types";
import { useHydrated } from "../hooks/use-hydrated";
import { VariatechApp } from "../features/variatech/variatech-app";
import { CompanyLogo } from "./company-logo";

export function AdminEntry() {
  const hydrated = useHydrated();
  const [state, setState] = useState<"loading" | "ready" | "login">("loading");
  const [email, setEmail] = useState("ayoub.louizat@ocpgroup.ma");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/session", { credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const body = await response.json() as { user: SessionUser };
        if (!active) return;
        setState(body.user.role === "admin" ? "ready" : "login");
      })
      .catch(() => { if (active) setState("login"); });
    return () => { active = false; };
  }, []);

  async function login(event: FormEvent) {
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
      const body = await response.json().catch(() => ({})) as { error?: string; user?: SessionUser };
      if (!response.ok) throw new Error(body.error ?? "Connexion impossible.");
      if (body.user?.role !== "admin") throw new Error("Ce compte ne dispose pas des droits administrateur.");
      setState("ready");
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Connexion impossible.");
      setBusy(false);
    }
  }

  if (state === "loading") return <main className="admin-auth-page"><div className="admin-auth-card"><span>VARIATECH</span><h1>Vérification de l’accès…</h1></div></main>;
  if (state === "ready") return <VariatechApp requiredRole="admin" />;

  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card">
        <Link href="/" className="admin-auth-logo-link" aria-label="Retour à l’accueil"><CompanyLogo className="admin-auth-logo" priority /></Link>
        <span className="admin-auth-kicker">ADMINISTRATION VARIATECH</span>
        <h1>Accès administrateur</h1>
        <p>Cet espace est réservé à la qualification technique, à la consolidation des besoins et à la gestion du référentiel VARIATECH.</p>
        <form className="admin-auth-form" onSubmit={login}>
          <label htmlFor="admin-email"><span>Adresse administrateur</span><input id="admin-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" disabled={!hydrated || busy} required /></label>
          <label htmlFor="admin-password"><span>Mot de passe</span><input id="admin-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" maxLength={128} disabled={!hydrated || busy} required /></label>
          {error && <p className="admin-auth-error" role="alert">{error}</p>}
          <button disabled={!hydrated || busy}>{busy ? "Vérification…" : "Accéder à l’administration"}</button>
        </form>
        <small>L’espace administrateur est séparé du portail Entité.</small>
      </section>
    </main>
  );
}
