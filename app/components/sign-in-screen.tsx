"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function SignInScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");

    if (["localhost", "127.0.0.1"].includes(window.location.hostname)) {
      try {
        const response = await fetch("/api/session", {
          method: "POST",
          credentials: "same-origin",
          headers: { "content-type": "application/json", "x-varia-request": "1" },
          body: JSON.stringify({ role: "entity" }),
        });
        if (!response.ok) throw new Error();
        router.push("/portal");
        return;
      } catch {
        setError("Le mode de développement n’est pas configuré. Activez DEV_AUTH_BYPASS pour tester localement.");
        setBusy(false);
        return;
      }
    }

    router.push("/portal");
  }

  return (
    <main className="entity-auth-page">
      <Link href="/" className="entity-auth-brand"><strong>VARIA</strong><span>DRIVE</span></Link>
      <section className="entity-auth-card">
        <header>
          <span>PORTAIL ENTITÉ</span>
          <h1>Se connecter</h1>
          <p>Accédez à vos demandes VFD et à leur suivi de qualification.</p>
        </header>

        <form onSubmit={submit} className="entity-auth-form">
          <label htmlFor="signin-email"><span>Adresse professionnelle</span><input id="signin-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="prenom.nom@ocp.ma" autoComplete="email" /></label>
          {error && <p className="entity-auth-error" role="alert">{error}</p>}
          <button className="entity-auth-primary" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</button>
        </form>

        <p className="entity-auth-switch">Besoin d’un accès ? <a href="mailto:support@variatech.ma?subject=Accès%20VARIA%20Drive">Contactez VARIATECH</a></p>
      </section>
    </main>
  );
}
