import Link from "next/link";

export function LandingPage() {
  return (
    <main className="vd-landing">
      <header className="vd-landing-header">
        <Link href="/" className="vd-wordmark"><strong>VARIA</strong><span>DRIVE</span></Link>
        <nav aria-label="Accès plateforme">
          <Link href="/login">Se connecter</Link>
          <Link href="/signup">Créer un compte</Link>
        </nav>
      </header>

      <section className="vd-hero">
        <div className="vd-hero-copy">
          <span className="vd-kicker">VARIATECH SOLUTIONS · JORF LASFAR</span>
          <h1>Les besoins VFD terrain, structurés pour la qualification.</h1>
          <p>
            VARIA Drive centralise les demandes en variateurs de vitesse, leurs caractéristiques techniques,
            les pièces jointes et leur suivi jusqu’à validation par VARIATECH.
          </p>
          <div className="vd-hero-links">
            <Link href="/login">Accéder au portail entité <span>→</span></Link>
            <Link href="/signup">Créer un compte entité <span>→</span></Link>
          </div>
        </div>
        <aside className="vd-hero-spec" aria-label="Fonctions principales">
          <div><span>01</span><strong>Recensement</strong><small>Puissance, tension, courant, application et environnement saisis selon le besoin réel.</small></div>
          <div><span>02</span><strong>Qualification</strong><small>Contrôle des informations, compléments et association d’une solution VARIATECH.</small></div>
          <div><span>03</span><strong>Consolidation</strong><small>Volumes par puissance, tension, application, entité et échéance.</small></div>
          <div><span>04</span><strong>Suivi</strong><small>Du brouillon jusqu’à la validation, l’offre, la commande et la clôture.</small></div>
        </aside>
      </section>

      <section className="vd-landing-strip">
        <div><span>DONNÉES TECHNIQUES</span><strong>Saisie libre, sans puissances imposées</strong></div>
        <div><span>DOCUMENTATION</span><strong>Plaques moteur, schémas et photos</strong></div>
        <div><span>ACCÈS</span><strong>Portail entité séparé de l’administration</strong></div>
      </section>

      <footer className="vd-landing-footer"><span>VARIA Drive · Plateforme interne VARIATECH</span><span>Jorf Lasfar</span></footer>
    </main>
  );
}
