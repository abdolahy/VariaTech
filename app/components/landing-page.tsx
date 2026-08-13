import Link from "next/link";

export function LandingPage() {
  return (
    <main className="vd-landing">
      <header className="vd-landing-header">
        <Link href="/" className="vd-wordmark"><strong>VARIA</strong><span>DRIVE</span></Link>
        <nav aria-label="Accès plateforme">
          <Link href="/signup">Créer un compte</Link>
          <Link href="/login">Se connecter</Link>
        </nav>
      </header>

      <section className="vd-hero" style={{ gridTemplateColumns: "minmax(0, 1fr)", gap: 0 }}>
        <div className="vd-hero-copy">
          <span className="vd-kicker">VARIATECH SOLUTIONS · JORF LASFAR</span>
          <h1>Recensement des besoins VFD.</h1>
          <p>
            Déclarez les caractéristiques réelles de votre besoin. VARIATECH assure ensuite la qualification
            technique et le suivi de la demande.
          </p>
          <div className="vd-hero-links">
            <Link href="/signup">Créer un compte <span>→</span></Link>
            <Link href="/login">Se connecter <span>→</span></Link>
          </div>
        </div>
      </section>

      <section className="vd-landing-strip">
        <div><span>DONNÉES TECHNIQUES</span><strong>Saisie libre, sans puissances imposées</strong></div>
        <div><span>DOCUMENTATION</span><strong>Plaques moteur, schémas et photos</strong></div>
        <div><span>ACCÈS</span><strong>Création de compte et connexion au portail</strong></div>
      </section>

      <footer className="vd-landing-footer"><span>VARIA Drive · Plateforme interne VARIATECH</span><span>Jorf Lasfar</span></footer>
    </main>
  );
}
