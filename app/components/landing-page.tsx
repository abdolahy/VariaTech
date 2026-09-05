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
          <a href="#parcours" className="vd-nav-section">Comment ça marche</a>
          <Link href="/signup" className="vd-nav-signup">Créer un compte</Link>
          <Link href="/login" className="vd-nav-primary">Se connecter <span aria-hidden="true">→</span></Link>
        </nav>
      </header>

      <section className="vd-hero">
        <div className="vd-hero-copy">
          <span className="vd-kicker">VARIA DRIVE · SÉLECTION & SUIVI VFD</span>
          <h1>Du besoin moteur<br /><em>à la bonne solution.</em></h1>
          <p>
            Explorez les gammes disponibles, transmettez les conditions réelles de votre installation et
            suivez chaque étape jusqu’à la solution VARIATECH qualifiée.
          </p>
          <div className="vd-hero-links">
            <Link href="/catalogue" className="vd-hero-primary">Explorer les solutions <span aria-hidden="true">→</span></Link>
            <Link href="/signup" className="vd-hero-secondary">Déclarer mon besoin</Link>
          </div>
          <div className="vd-hero-specs" aria-label="Périmètre du catalogue">
            <div><strong>400 / 690 V</strong><span>Réseaux industriels</span></div>
            <div><strong>5,5 → 132 kW</strong><span>Références publiées</span></div>
            <div><strong>Valeurs exactes</strong><span>Aucun palier imposé</span></div>
          </div>
        </div>

        <aside className="vd-hero-visual" aria-label="Ingénierie industrielle VARIATECH">
          <video className="vd-hero-film" autoPlay muted loop playsInline preload="metadata" poster="/variatech-industrial-poster.jpg" aria-hidden="true">
            <source src="/variatech-industrial-motion-mobile.mp4" type="video/mp4" media="(max-width: 600px)" />
            <source src="/variatech-industrial-motion.mp4" type="video/mp4" />
          </video>
          <div className="vd-film-shade" aria-hidden="true" />
          <div className="vd-film-meta">
            <span>ÉLECTRONIQUE DE PUISSANCE</span>
            <b>DESIGN / COMMANDE / INTÉGRATION</b>
          </div>
          <div className="vd-film-caption">
            <span>01—04</span>
            <strong>Une plateforme pensée pour les équipes qui spécifient, exploitent et maintiennent les entraînements industriels.</strong>
          </div>
        </aside>
      </section>

      <section className="vd-sovereignty" aria-labelledby="sovereignty-title">
        <div className="vd-sovereignty-copy">
          <span>VARIATECH SOLUTIONS · SBU MANUFACTURING</span>
          <h2 id="sovereignty-title">Une technologie souveraine, conçue au plus près du terrain.</h2>
          <p>
            VARIATECH maîtrise la chaîne de développement en électronique de puissance, du design
            électronique et logiciel à l’intégration sur les installations industrielles. Cette dynamique
            mobilise les compétences internes et l’écosystème scientifique de l’UM6P.
          </p>
          <div className="vd-capability-tags" aria-label="Champs de développement">
            <span><b>01</b>Variateurs de vitesse</span><span><b>02</b>Drivers & cartes électroniques</span>
            <span><b>03</b>Démarreurs, chargeurs & onduleurs</span><span><b>04</b>Modules de puissance & contrôle</span>
          </div>
          <Link href="/catalogue" className="vd-story-link">Voir le catalogue VARIA Drive <span aria-hidden="true">→</span></Link>
        </div>
        <div className="vd-milestone">
          <span>PREUVE DE CAPACITÉ</span>
          <strong>5 kW</strong>
          <h3>Un prototype conçu, assemblé et testé en moins de sept mois.</h3>
          <p>Reverse engineering, conception matérielle et logicielle, loi de commande moteur, DSP et validation en conditions industrielles.</p>
          <small>Un jalon vers une gamme industrialisée et des mini-séries qualifiées, au service d’un écosystème Made in Morocco.</small>
        </div>
      </section>

      <section className="vd-user-journey" id="parcours">
        <header className="vd-section-heading light">
          <div><span>VOTRE PARCOURS</span><h2>Une demande lisible, du terrain jusqu’à la commande.</h2></div>
          <p>Vous gardez une vue claire sur ce qui a été transmis, ce qui nécessite votre attention et la solution retenue pour votre entité.</p>
        </header>
        <div className="vd-journey-grid">
          <article><b>01</b><span>EXPLORER</span><h3>Repérez les gammes compatibles</h3><p>Consultez puissances, tensions, protections, applications et protocoles sans créer de compte.</p></article>
          <article><b>02</b><span>S’INSCRIRE</span><h3>Ouvrez votre espace Entité</h3><p>Utilisez votre adresse @ocpgroup.ma et choisissez un mot de passe robuste.</p></article>
          <article><b>03</b><span>DÉCLARER</span><h3>Décrivez le besoin réel</h3><p>Transmettez la plaque moteur, le réseau, la commande, l’environnement et l’échéance.</p></article>
          <article><b>04</b><span>SUIVRE</span><h3>Gardez la maîtrise du dossier</h3><p>Retrouvez le statut, les compléments attendus, la solution proposée et l’avancement de la commande.</p></article>
        </div>
      </section>

      <section className="vd-landing-cta">
        <div><span>PRÊT À STRUCTURER VOTRE BESOIN ?</span><h2>Commencez avec les valeurs exactes de votre installation.</h2></div>
        <div><Link href="/signup">Créer mon compte <span aria-hidden="true">→</span></Link><small>Inscription réservée aux adresses @ocpgroup.ma</small></div>
      </section>

      <footer className="vd-landing-footer"><CompanyLogo className="vd-footer-logo" /><span>Plateforme VARIA Drive</span><span>© 2026 VARIATECH Solutions · Engineered for Industry</span></footer>
    </main>
  );
}
