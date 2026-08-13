"use client";

import Link from "next/link";
import { useState, type MouseEvent } from "react";
import type { UserRole } from "../../lib/types";

const spaces = [
  {
    role: "entity" as const,
    href: "/portal",
    index: "01",
    title: "Portail entité",
    description: "Déclarer un besoin VFD, joindre les données techniques et suivre son traitement.",
    action: "Se connecter",
  },
  {
    role: "admin" as const,
    href: "/admin",
    index: "02",
    title: "Espace VARIATECH",
    description: "Analyser les demandes reçues, qualifier les dossiers et valider les spécifications.",
    action: "Accéder à l’administration",
  },
];

type PreviewEntity = { name: string; email: string; entity: string };

function savedPreviewEntity(): PreviewEntity | null {
  try {
    const raw = window.localStorage.getItem("varia_preview_entity");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PreviewEntity;
    if (!parsed?.name || !parsed?.email || !parsed?.entity) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function LoginScreen() {
  const [opening, setOpening] = useState<UserRole | null>(null);
  const [error, setError] = useState("");

  async function openSpace(event: MouseEvent<HTMLAnchorElement>, role: UserRole, href: string) {
    event.preventDefault();
    setOpening(role);
    setError("");
    try {
      const profile = role === "entity" ? savedPreviewEntity() : null;
      const response = await fetch("/api/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", "x-varia-request": "1" },
        body: JSON.stringify({ role, ...(profile ?? {}) }),
      });
      if (response.ok) {
        window.location.assign(href);
        return;
      }
      if (response.status === 404) {
        window.location.assign(href);
        return;
      }
      throw new Error("Session indisponible.");
    } catch {
      setOpening(null);
      setError("Impossible d’ouvrir cet espace. Vérifiez la configuration d’accès.");
    }
  }

  return (
    <main className="login-page">
      <header className="login-header">
        <div className="login-brand"><span className="login-brand-mark" aria-hidden="true"><i /><i /><i /></span><span><strong>VARIA</strong><b>DRIVE</b></span></div>
        <span>VARIATECH Solutions</span>
      </header>

      <section className="login-layout">
        <div className="login-intro">
          <span className="login-kicker">RECENSEMENT ET QUALIFICATION VFD</span>
          <h1>Les besoins terrain,<br />structurés pour décision.</h1>
          <p>Un accès unique pour déclarer les caractéristiques réelles des installations et piloter leur qualification technique.</p>
          <dl>
            <div><dt>01</dt><dd><strong>Saisie technique</strong><span>Puissance, tension et contraintes réelles</span></dd></div>
            <div><dt>02</dt><dd><strong>Qualification VARIATECH</strong><span>Analyse et validation des demandes</span></dd></div>
            <div><dt>03</dt><dd><strong>Suivi</strong><span>Statut clair pour chaque demande transmise</span></dd></div>
          </dl>
        </div>

        <div className="login-panel">
          <div className="login-panel-head"><span>CONNEXION</span><h2>Choisissez votre espace</h2><p>Connectez-vous comme demandeur ou administrateur VARIATECH.</p></div>
          <div className="login-space-list">
            {spaces.map((space) => (
              <Link key={space.role} className="login-space" href={space.href} onClick={(event) => openSpace(event, space.role, space.href)} aria-busy={opening === space.role}>
                <span className="login-space-index">{space.index}</span>
                <span><strong>{space.title}</strong><small>{space.description}</small><b>{opening === space.role ? "Ouverture…" : space.action} <i aria-hidden="true">→</i></b></span>
              </Link>
            ))}
          </div>
          <div className="login-security"><i aria-hidden="true" /><span><strong>Nouveau demandeur ?</strong><Link href="/signup">Créer un compte entité</Link></span></div>
          {error && <p className="login-error" role="alert">{error}</p>}
        </div>
      </section>

      <footer className="login-footer"><span>VARIA Drive · Jorf Lasfar</span><a href="mailto:support@variatech.ma?subject=Accès%20VARIA%20Drive">Assistance d’accès</a></footer>
    </main>
  );
}
