"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function EntitySignupScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [entity, setEntity] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || !entity.trim()) return setError("Renseignez votre nom, votre email et votre entité.");
    if (password.length < 6) return setError("Le mot de passe doit contenir au moins 6 caractères.");
    if (password !== confirmPassword) return setError("Les mots de passe ne correspondent pas.");

    setSubmitting(true);
    try {
      const profile = { name: name.trim(), email: email.trim().toLowerCase(), entity: entity.trim() };
      const response = await fetch("/api/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", "x-varia-request": "1" },
        body: JSON.stringify({ role: "entity", ...profile }),
      });
      if (!response.ok) throw new Error("Création de compte indisponible.");
      window.localStorage.setItem("varia_preview_entity", JSON.stringify(profile));
      router.push("/portal");
    } catch {
      setSubmitting(false);
      setError("Impossible de créer le compte pour le moment.");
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
          <span className="login-kicker">PORTAIL ENTITÉ</span>
          <h1>Créer votre accès<br />en quelques instants.</h1>
          <p>Votre compte vous permet de déclarer un besoin VFD, transmettre les caractéristiques techniques et suivre sa validation par VARIATECH.</p>
          <dl>
            <div><dt>01</dt><dd><strong>Créer le compte</strong><span>Identité professionnelle et entité</span></dd></div>
            <div><dt>02</dt><dd><strong>Soumettre une demande</strong><span>Données moteur, VFD et documents</span></dd></div>
            <div><dt>03</dt><dd><strong>Suivre la validation</strong><span>Statut mis à jour par VARIATECH</span></dd></div>
          </dl>
        </div>

        <form className="login-panel" onSubmit={submit}>
          <div className="login-panel-head"><span>CRÉATION DE COMPTE</span><h2>Compte demandeur</h2><p>Renseignez vos informations professionnelles.</p></div>
          <div className="form-grid">
            <label className="field"><span>Nom complet *</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Youssef El Amrani" autoComplete="name" /></label>
            <label className="field"><span>Email professionnel *</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nom@ocp.ma" autoComplete="email" /></label>
            <label className="field"><span>Entité *</span><input value={entity} onChange={(e) => setEntity(e.target.value)} placeholder="Ex. OCP — Laverie" /></label>
            <label className="field"><span>Mot de passe *</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></label>
            <label className="field"><span>Confirmer le mot de passe *</span><input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" /></label>
          </div>
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="primary" type="submit" disabled={submitting}>{submitting ? "Création…" : "Créer mon compte"}</button>
          <div className="login-security"><i aria-hidden="true" /><span><strong>Déjà inscrit ?</strong><Link href="/login">Retour à la connexion</Link></span></div>
        </form>
      </section>

      <footer className="login-footer"><span>VARIA Drive · Jorf Lasfar</span><span>Plateforme interne VARIATECH</span></footer>
    </main>
  );
}
