import Link from "next/link";
import { CompanyLogo } from "./company-logo";

export function LandingPage() {
  return (
    <main className="vd-landing">
      <header className="vd-landing-header">
        <Link href="/" className="vd-logo-link" aria-label="VARIATECH Solutions — Accueil">
          <CompanyLogo className="vd-header-logo" priority />
        </Link>
        <nav aria-label="Accès plateforme">
          <Link href="/catalogue" className="vd-nav-section">Catalogue</Link>
          <a href="#plateforme" className="vd-nav-section">La plateforme</a>
          <a href="#parcours" className="vd-nav-section">Le parcours</a>
          <Link href="/login" className="vd-nav-primary">Accéder à l’espace <span aria-hidden="true">↗</span></Link>
        </nav>
      </header>

      <section className="vd-hero">
        <div className="vd-hero-copy">
          <span className="vd-kicker"><i aria-hidden="true" /> Plateforme de qualification VFD</span>
          <h1>Le bon variateur.<br /><em>Pour le vrai besoin.</em></h1>
          <p>
            VARIA Drive relie les équipes terrain et les experts VARIATECH dans un même parcours :
            recenser, qualifier et suivre chaque besoin en variation de vitesse.
          </p>
          <div className="vd-hero-links">
            <Link href="/signup" className="vd-hero-primary">Déclarer un besoin <span aria-hidden="true">→</span></Link>
            <Link href="/catalogue" className="vd-hero-secondary">Voir le catalogue</Link>
          </div>
          <div className="vd-hero-specs" aria-label="Périmètre du catalogue">
            <div><strong>01</strong><span>Besoin terrain structuré</span></div>
            <div><strong>02</strong><span>Qualification experte</span></div>
            <div><strong>03</strong><span>Suivi centralisé</span></div>
          </div>
        </div>

        <aside className="vd-hero-visual" aria-label="Ingénierie industrielle VARIATECH">
          <video className="vd-hero-film" autoPlay muted loop playsInline preload="metadata" poster="/variatech-industrial-poster.jpg" aria-hidden="true">
            <source src="/variatech-industrial-motion-mobile.mp4" type="video/mp4" media="(max-width: 600px)" />
            <source src="/variatech-industrial-motion.mp4" type="video/mp4" />
          </video>
          <div className="vd-film-shade" aria-hidden="true" />
          <div className="vd-film-meta">
            <span>VARIATECH · INDUSTRY 4.0</span>
            <b><i aria-hidden="true" /> SYSTÈME ACTIF</b>
          </div>
          <div className="vd-film-caption">
            <span>VFD / 01</span>
            <strong>De la donnée moteur à une solution qualifiée, sans perdre le contexte du terrain.</strong>
          </div>
        </aside>
      </section>

      <section className="vd-proof-strip" aria-label="Valeur de la plateforme">
        <p>Un processus industriel, rendu lisible.</p>
        <div><strong>Donnée unique</strong><span>Une fiche complète par besoin</span></div>
        <div><strong>Décision tracée</strong><span>Chaque étape reste visible</span></div>
        <div><strong>Vision consolidée</strong><span>Des volumes prêts à analyser</span></div>
      </section>

      <section className="vd-sovereignty" id="plateforme" aria-labelledby="sovereignty-title">
        <div className="vd-sovereignty-copy">
          <span>UNE PLATEFORME, DEUX ESPACES</span>
          <h2 id="sovereignty-title">Le terrain formule.<br />L’expertise qualifie.</h2>
          <p>
            Les entités décrivent leurs conditions réelles d’exploitation. VARIATECH transforme ces données
            en décisions techniques cohérentes, comparables et directement exploitables.
          </p>
          <div className="vd-capability-tags" aria-label="Capacités de la plateforme">
            <span><b>01</b><i><strong>Espace Entité</strong>Caractéristiques moteur, environnement, pièces jointes et échéance.</i></span>
            <span><b>02</b><i><strong>Espace VARIATECH</strong>Qualification, association produit, priorisation et commentaires.</i></span>
            <span><b>03</b><i><strong>Catalogue VFD</strong>Références, tensions, puissances, protocoles et disponibilités.</i></span>
          </div>
          <Link href="/catalogue" className="vd-story-link">Explorer les solutions <span aria-hidden="true">→</span></Link>
        </div>
        <div className="vd-milestone">
          <div className="vd-milestone-top"><span>VARIA DRIVE</span><small>PLATEFORME / 2026</small></div>
          <p className="vd-milestone-number">400<span>—690 V</span></p>
          <h3>Une lecture commune des besoins en entraînement industriel.</h3>
          <p>Les valeurs exactes sont conservées. Aucun palier de puissance n’est imposé à la saisie.</p>
          <div className="vd-milestone-bottom"><span>Recenser</span><span>Qualifier</span><span>Consolider</span></div>
        </div>
      </section>

      <section className="vd-user-journey" id="parcours">
        <header className="vd-section-heading light">
          <div><span>LE PARCOURS</span><h2>Quatre étapes.<br />Une décision claire.</h2></div>
          <p>Un flux simple qui conserve les données techniques, les échanges et le statut du dossier au même endroit.</p>
        </header>
        <div className="vd-journey-grid">
          <article><b>01</b><span>CADRER</span><h3>Identifier l’usage</h3><p>Application, criticité, installation et calendrier donnent le contexte.</p></article>
          <article><b>02</b><span>DÉCRIRE</span><h3>Documenter le moteur</h3><p>Plaque, tension, puissance et commande sont saisis sans approximation.</p></article>
          <article><b>03</b><span>QUALIFIER</span><h3>Associer la solution</h3><p>L’équipe VARIATECH analyse et propose la référence adaptée.</p></article>
          <article><b>04</b><span>PILOTER</span><h3>Suivre et consolider</h3><p>Statuts, volumes et exports restent disponibles pour la décision.</p></article>
        </div>
      </section>

      <section className="vd-landing-cta">
        <div><span>PASSER À L’ACTION</span><h2>Transformez un besoin terrain en décision technique.</h2></div>
        <div><Link href="/signup">Créer mon espace <span aria-hidden="true">→</span></Link><Link href="/catalogue" className="vd-cta-secondary">Parcourir le catalogue</Link><small>Accès Entité réservé aux adresses @ocpgroup.ma</small></div>
      </section>

      <footer className="vd-landing-footer"><CompanyLogo className="vd-footer-logo" /><span>VARIA Drive · Qualification VFD</span><span>© 2026 VARIATECH Solutions</span></footer>
    </main>
  );
}
