import Link from "next/link";

export default function NotFound() {
  return (
    <main className="access-screen">
      <section className="access-card">
        <div className="access-symbol" aria-hidden="true">404</div>
        <span className="eyebrow">RESSOURCE INTROUVABLE</span>
        <h1>Cette page n’existe pas</h1>
        <p>Le lien utilisé est incomplet ou la ressource a été déplacée.</p>
        <Link className="primary button-link" href="/">Retour à la plateforme</Link>
      </section>
    </main>
  );
}
