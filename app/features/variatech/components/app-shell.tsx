"use client";

import type { ReactNode } from "react";
import type { SessionUser } from "../../../../lib/types";
import type { AdminView, EntityView, Portal, View } from "../types";

export function Logo() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <span><strong>VARIA</strong><b>DRIVE</b></span>
    </div>
  );
}

export function AccessScreen({ loading = false, error }: {
  loading?: boolean;
  error?: { message: string; status: number; requestId?: string };
}) {
  const accessRequired = error?.status === 401 || error?.status === 403;
  return (
    <main className="access-screen">
      <section className="access-card" aria-live="polite">
        <Logo />
        <div className={`access-symbol ${loading ? "loading" : ""}`} aria-hidden="true">
          {loading ? "" : accessRequired ? "⌁" : "!"}
        </div>
        <span className="eyebrow">ACCÈS VARIA DRIVE</span>
        <h1>{loading ? "Ouverture de votre espace" : accessRequired ? "Accès non autorisé" : "Service indisponible"}</h1>
        <p>{loading ? "Vérification de la session professionnelle…" : error?.message}</p>
        {!loading && (accessRequired
          ? <a className="primary button-link" href="/login">Retour à la connexion</a>
          : <button className="primary" onClick={() => window.location.reload()}>Réessayer</button>)}
        {error?.requestId && <small>Référence support : {error.requestId}</small>}
      </section>
    </main>
  );
}

export function Sidebar({ portal, view, user, onView, onNew }: {
  portal: Portal;
  view: View;
  user: SessionUser;
  onView: (view: View) => void;
  onNew: () => void;
}) {
  const entityNav: { key: EntityView; icon: string; label: string }[] = [
    { key: "dashboard", icon: "01", label: "Vue d’ensemble" },
    { key: "requests", icon: "02", label: "Mes demandes" },
    { key: "catalogue", icon: "03", label: "Catalogue VFD" },
  ];
  const adminNav: { key: AdminView; icon: string; label: string }[] = [
    { key: "pilotage", icon: "01", label: "Pilotage" },
    { key: "qualification", icon: "02", label: "Qualification" },
    { key: "consolidation", icon: "03", label: "Consolidation" },
    { key: "catalogue", icon: "04", label: "Référentiel" },
  ];
  const nav = portal === "entity" ? entityNav : adminNav;

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <Logo />
        <span className="solution-label">VARIATECH SOLUTIONS</span>
        <span className="workspace-label">{portal === "entity" ? "Portail entité" : "Administration"}</span>
      </div>
      {portal === "entity" && <button className="primary sidebar-cta" onClick={onNew}><span>＋</span> Nouvelle demande</button>}
      <nav className="side-nav" aria-label="Navigation principale">
        <p>{portal === "entity" ? "MON ESPACE" : "ESPACE VARIATECH"}</p>
        {nav.map((item) => (
          <button key={item.key} className={view === item.key ? "active" : ""} onClick={() => onView(item.key)}>
            <span aria-hidden="true">{item.icon}</span>{item.label}
          </button>
        ))}
      </nav>
      <div className="side-bottom">
        <a className="help-link" href="mailto:support@variatech.ma?subject=Support%20VARIA%20Drive"><span>?</span> Centre d’aide</a>
        <a className="signout-link" href="/logout"><span aria-hidden="true">↗</span> Se déconnecter</a>
        <div className="user-card">
          <div className="avatar">{user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</div>
          <div><strong>{user.name}</strong><small>{user.entity}</small></div>
          <span className="session-dot" title="Session active" />
        </div>
      </div>
    </aside>
  );
}

export function Topbar({ portal, user, onNew }: { portal: Portal; user: SessionUser; onNew: () => void }) {
  return (
    <header className="topbar">
      <div className="mobile-brand"><Logo /></div>
      <div className="crumb"><span>Jorf Lasfar</span><b>/</b>{portal === "entity" ? user.entity : "Administration VARIATECH"}</div>
      <div className="top-actions">
        <span className="secure-session"><i /> Session sécurisée</span>
        {portal === "entity" && <button className="top-new" onClick={onNew}>＋ <span>Nouvelle demande</span></button>}
      </div>
    </header>
  );
}

export function MobileNav({ portal, view, onView }: { portal: Portal; view: View; onView: (view: View) => void }) {
  const items: { key: View; icon: string; label: string }[] = portal === "entity"
    ? [
      { key: "dashboard", icon: "01", label: "Accueil" },
      { key: "requests", icon: "02", label: "Demandes" },
      { key: "catalogue", icon: "03", label: "Catalogue" },
    ]
    : [
      { key: "pilotage", icon: "01", label: "Pilotage" },
      { key: "qualification", icon: "02", label: "Demandes" },
      { key: "consolidation", icon: "03", label: "Volumes" },
      { key: "catalogue", icon: "04", label: "Catalogue" },
    ];
  return (
    <nav className={`mobile-nav ${portal}`} aria-label="Navigation mobile">
      {items.map((item) => (
        <button type="button" key={item.key} className={view === item.key ? "active" : ""} onClick={() => onView(item.key)} aria-current={view === item.key ? "page" : undefined}>
          <span aria-hidden="true">{item.icon}</span><small>{item.label}</small>
        </button>
      ))}
    </nav>
  );
}

export function SectionTitle({ eyebrow, title, description, action }: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-title">
      <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1><p>{description}</p></div>
      {action}
    </div>
  );
}

export function Metric({ label, value, trend, tone, icon }: {
  label: string;
  value: string;
  trend: string;
  tone: string;
  icon: string;
}) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${tone}`}>{icon}</div>
      <div><span>{label}</span><strong>{value}</strong><small>{trend}</small></div>
    </div>
  );
}
