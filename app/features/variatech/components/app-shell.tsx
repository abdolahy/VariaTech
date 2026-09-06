"use client";

import type { ReactNode } from "react";
import type { SessionUser, VfdRequest } from "../../../../lib/types";
import { CompanyLogo } from "../../../components/company-logo";
import type { AdminView, EntityView, Portal, View } from "../types";
import { NotificationBell } from "./notification-bell";

export function Logo() {
  return (
    <div className="brand company-portal-brand">
      <CompanyLogo priority />
    </div>
  );
}

export function AccessScreen({
  loading = false,
  error,
}: {
  loading?: boolean;
  error?: { message: string; status: number; requestId?: string };
}) {
  const accessRequired = error?.status === 401 || error?.status === 403;
  return (
    <main className="access-screen">
      <section className="access-card" aria-live="polite">
        <Logo />
        <span className="eyebrow">VARIATECH SOLUTIONS</span>
        <h1>
          {loading
            ? "Ouverture de votre espace"
            : accessRequired
              ? "Accès non autorisé"
              : "Service indisponible"}
        </h1>
        <p>
          {loading
            ? "Vérification de votre session professionnelle…"
            : error?.message}
        </p>
        {!loading &&
          (accessRequired ? (
            <a className="primary button-link" href="/login">
              Retour à la connexion
            </a>
          ) : (
            <button
              className="primary"
              onClick={() => window.location.reload()}
            >
              Réessayer
            </button>
          ))}
        {error?.requestId && (
          <small>Référence support : {error.requestId}</small>
        )}
      </section>
    </main>
  );
}

export function Sidebar({
  portal,
  view,
  user,
  onView,
  onNew,
}: {
  portal: Portal;
  view: View;
  user: SessionUser;
  onView: (view: View) => void;
  onNew: () => void;
}) {
  const entityNav: { key: EntityView; index: string; label: string }[] = [
    { key: "dashboard", index: "01", label: "Vue d’ensemble" },
    { key: "requests", index: "02", label: "Mes demandes" },
  ];
  const adminNav: { key: AdminView; index: string; label: string }[] = [
    { key: "pilotage", index: "01", label: "Pilotage" },
    { key: "qualification", index: "02", label: "Qualification" },
    { key: "consolidation", index: "03", label: "Consolidation" },
  ];
  const nav = portal === "entity" ? entityNav : adminNav;

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <Logo />
        <span className="solution-label">ENGINEERED FOR INDUSTRY</span>
        <span className="workspace-label">
          {portal === "entity" ? "PORTAIL ENTITÉ" : "ADMINISTRATION"}
        </span>
      </div>
      {portal === "entity" && (
        <button className="primary sidebar-cta" onClick={onNew}>
          <span>＋</span> Nouvelle demande
        </button>
      )}
      <nav className="side-nav" aria-label="Navigation principale">
        {nav.map((item) => (
          <button
            key={item.key}
            className={view === item.key ? "active" : ""}
            onClick={() => onView(item.key)}
          >
            <span aria-hidden="true">{item.index}</span>
            {item.label}
          </button>
        ))}
      </nav>
      <div className="side-bottom">
        <a
          className="help-link"
          href="mailto:support@variatech.ma?subject=Support%20VARIA%20Drive"
        >
          Assistance
        </a>
        <a className="signout-link" href="/logout">
          Se déconnecter
        </a>
        <div className="user-card">
          <div className="avatar">
            {user.name
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0])
              .join("")
              .toUpperCase()}
          </div>
          <div>
            <strong>{user.name}</strong>
            <small>{user.entity}</small>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function Topbar({
  portal,
  user,
  requests,
  onNew,
  onSelect,
}: {
  portal: Portal;
  user: SessionUser;
  requests: VfdRequest[];
  onNew: () => void;
  onSelect: (item: VfdRequest) => void;
}) {
  return (
    <header className="topbar">
      <div className="mobile-brand">
        <Logo />
      </div>
      <div className="crumb">
        <span>Jorf Lasfar</span>
        <b>/</b>
        {portal === "entity" ? user.entity : "VARIATECH"}
      </div>
      <div className="top-actions">
        {portal === "entity" && (
          <NotificationBell userId={user.id} requests={requests} onSelect={onSelect} />
        )}
        <span className="environment-label">{portal === "entity" ? "PORTAIL ENTITÉ" : "ADMINISTRATION"}</span>
        {portal === "entity" && (
          <button className="top-new" onClick={onNew}>
            ＋ <span>Nouvelle demande</span>
          </button>
        )}
      </div>
    </header>
  );
}

export function MobileNav({
  portal,
  view,
  onView,
}: {
  portal: Portal;
  view: View;
  onView: (view: View) => void;
}) {
  const items: { key: View; index: string; label: string }[] =
    portal === "entity"
      ? [
          { key: "dashboard", index: "01", label: "Accueil" },
          { key: "requests", index: "02", label: "Demandes" },
        ]
      : [
          { key: "pilotage", index: "01", label: "Pilotage" },
          { key: "qualification", index: "02", label: "Demandes" },
          { key: "consolidation", index: "03", label: "Volumes" },
        ];
  return (
    <nav className={`mobile-nav ${portal}`} aria-label="Navigation mobile">
      {items.map((item) => (
        <button
          type="button"
          key={item.key}
          className={view === item.key ? "active" : ""}
          onClick={() => onView(item.key)}
          aria-current={view === item.key ? "page" : undefined}
        >
          <span aria-hidden="true">{item.index}</span>
          <small>{item.label}</small>
        </button>
      ))}
    </nav>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-title">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Metric({
  label,
  value,
  trend,
  tone,
  icon,
}: {
  label: string;
  value: string;
  trend: string;
  tone: string;
  icon: string;
}) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${tone}`}>{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{trend}</small>
      </div>
    </div>
  );
}
