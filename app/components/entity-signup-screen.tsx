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
    <main className="entity-auth-page">
      <Link href="/" className="entity-auth-brand"><strong>VARIA</strong><span>DRIVE</span></Link>
      <section className="entity-auth-card">
        <header>
          <span>PORTAIL ENTITÉ</span>
          <h1>Créer un compte</h1>
        </header>

        <form onSubmit={submit} className="entity-auth-form">
          <label><span>Nom complet</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Youssef El Amrani" autoComplete="name" required /></label>
          <label><span>Email professionnel</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="prenom.nom@ocp.ma" autoComplete="email" required /></label>
          <label><span>Entité</span><input value={entity} onChange={(event) => setEntity(event.target.value)} placeholder="OCP — Laverie" required /></label>
          <label><span>Mot de passe</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required /></label>
          <label><span>Confirmer le mot de passe</span><input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" required /></label>
          {error && <p className="entity-auth-error" role="alert">{error}</p>}
          <button className="entity-auth-primary" disabled={submitting}>{submitting ? "Création…" : "Créer le compte"}</button>
        </form>

        <p className="entity-auth-switch">Déjà inscrit ? <Link href="/login">Se connecter</Link></p>
      </section>
    </main>
  );
}
