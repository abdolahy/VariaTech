"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SessionUser } from "../../lib/types";
import { VariatechApp } from "../features/variatech/variatech-app";

export function AdminEntry() {
  const [state, setState] = useState<"loading" | "ready" | "login">("loading");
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

  async function login() {
    setError("");
    if (["localhost", "127.0.0.1"].includes(window.location.hostname)) {
      const response = await fetch("/api/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", "x-varia-request": "1" },
        body: JSON.stringify({ role: "admin" }),
      });
      if (!response.ok) {
        setError("Le mode administrateur local n’est pas configuré. Activez DEV_AUTH_BYPASS.");
        return;
      }
    }
    window.location.reload();
  }

  if (state === "loading") return <main className="admin-auth-page"><div className="admin-auth-card"><span>VARIATECH</span><h1>Vérification de l’accès…</h1></div></main>;
  if (state === "ready") return <VariatechApp requiredRole="admin" />;

  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card">
        <Link href="/" className="admin-auth-brand"><strong>VARIA</strong><span>DRIVE</span></Link>
        <span className="admin-auth-kicker">ADMINISTRATION VARIATECH</span>
        <h1>Accès administrateur</h1>
        <p>Cet espace est réservé à la qualification technique, la consolidation des besoins et la gestion du référentiel VARIATECH.</p>
        {error && <p className="admin-auth-error" role="alert">{error}</p>}
        <button onClick={login}>Accéder à l’administration</button>
        <small>L’espace administrateur est séparé du portail Entité.</small>
      </section>
    </main>
  );
}
