"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export function SignInScreen() {
  const [email, setEmail] = useState("");
  const [space, setSpace] = useState<"entity" | "admin">("entity");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");

    // Local development keeps the existing safe dev-session mechanism.
    if (["localhost", "127.0.0.1"].includes(window.location.hostname)) {
      try {
        const response = await fetch("/api/session", {
          method: "POST",
          credentials: "same-origin",
          headers: { "content-type": "application/json", "x-varia-request": "1" },
          body: JSON.stringify({ role: space }),
        });
        if (!response.ok) throw new Error();
        window.location.assign(space === "admin" ? "/admin" : "/portal");
        return;
      } catch {
        setError("Le mode de développement n’est pas configuré. Activez DEV_AUTH_BYPASS pour tester localement.");
        setBusy(false);
        return;
      }
    }

    // In the secured environment, identity is provided by the enterprise access layer.
    window.location.assign(space === "admin" ? "/admin" : "/portal");
  }

  return (
    <main className="auth-page industrial-auth">
      <section className="auth-brand-panel">
        <Link href="/" className="auth-wordmark"><span>VARIA</span> DRIVE</Link>
        <div className="auth-brand-copy">
          <span className="auth-overline">VARIATECH SOLUTIONS · JORF LASFAR</span>
          <h1>Recensement et qualification des besoins VFD.</h1>
          <p>Une plateforme interne pour structurer les besoins terrain, consolider les volumes et préparer leur qualification technique.</p>
        </div>
        <small>Accès réservé aux utilisateurs autorisés.</small>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <div className="auth-heading">
            <span>CONNEXION</span>
            <h2>Accéder à la plateforme</h2>
            <p>Utilisez votre adresse professionnelle. L’accès final reste soumis aux droits attribués par VARIATECH.</p>
          </div>

          <form onSubmit={submit} className="auth-form">
            <label>
              <span>Adresse professionnelle</span>
              <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="prenom.nom@ocp.ma" autoComplete="email" />
            </label>

            <fieldset>
              <legend>Espace</legend>
              <div className="auth-role-choice">
                <label className={space === "entity" ? "selected" : ""}>
                  <input type="radio" name="space" value="entity" checked={space === "entity"} onChange={() => setSpace("entity")} />
                  <span><strong>Entité OCP</strong><small>Déclaration et suivi des besoins</small></span>
                </label>
                <label className={space === "admin" ? "selected" : ""}>
                  <input type="radio" name="space" value="admin" checked={space === "admin"} onChange={() => setSpace("admin")} />
                  <span><strong>VARIATECH</strong><small>Qualification et consolidation</small></span>
                </label>
              </div>
            </fieldset>

            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" disabled={busy}>{busy ? "Ouverture…" : "Continuer"}</button>
          </form>

          <div className="auth-footer-note">
            <span>Vous n’avez pas encore d’accès ?</span>
            <Link href="/signup">Demander un compte</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
