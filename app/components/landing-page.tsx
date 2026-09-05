import Link from "next/link";
import { Teko } from "next/font/google";
import { CompanyLogo } from "./company-logo";

const plate = Teko({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-plate",
});

export function LandingPage() {
  return (
    <main className={`vd-landing ${plate.variable}`}>
      <div className="vd-stage">
        <header className="vd-landing-header">
          <Link href="/" className="vd-logo-link" aria-label="VARIATECH Solutions — Accueil">
            <CompanyLogo className="vd-header-logo" priority />
          </Link>
          <nav aria-label="Accès plateforme">
            <Link href="/catalogue" className="vd-nav-section">Catalogue</Link>
            <a href="#plateforme" className="vd-nav-section">La plateforme</a>
            <a href="#parcours" className="vd-nav-section">Le parcours</a>
            <Link href="/signup" className="vd-nav-signup">Créer un compte</Link>
            <Link href="/login" className="vd-nav-primary">Se connecter</Link>
          </nav>
        </header>

        <section className="vd-hero">
          <div className="vd-hero-visual" aria-hidden="true">
            <video className="vd-hero-film" autoPlay muted loop playsInline preload="metadata" poster="/variatech-industrial-poster.jpg">
              <source src="/variatech-industrial-motion-mobile.mp4" type="video/mp4" media="(max-width: 600px)" />
              <source src="/variatech-industrial-motion.mp4" type="video/mp4" />
            </video>
            <div className="vd-film-shade" />
          </div>

          <div className="vd-hero-copy">
            <span className="vd-kicker">Plateforme de qualification VFD</span>
            <h1>Le bon variateur.<br /><em>Pour le vrai besoin.</em></h1>
            <p>
              VARIA Drive relie les équipes terrain et les experts VARIATECH dans un même parcours :
              recenser, qualifier et suivre chaque besoin en variation de vitesse.
            </p>
            <div className="vd-hero-links">
              <Link href="/signup" className="vd-hero-primary">Déclarer un besoin <span aria-hidden="true">→</span></Link>
              <Link href="/catalogue" className="vd-hero-secondary">Explorer les solutions</Link>
            </div>
          </div>

          <aside className="vd-faceplate" aria-label="Afficheur variateur VARIA Drive">
            <div className="vd-faceplate-top">
              <span>VARIA DRIVE</span>
              <b><i aria-hidden="true" /> RUN</b>
            </div>
            <div className="vd-faceplate-lcd">
              <small>OUTPUT FREQUENCY</small>
              <strong>50.00<span>Hz</span></strong>
            </div>
            <dl>
              <div><dt>Réseau</dt><dd>400 / 690 V</dd></div>
              <div><dt>Puissance</dt><dd>5,5 — 132 kW</dd></div>
              <div><dt>Saisie</dt><dd>Valeurs exactes</dd></div>
            </dl>
            <p>De la donnée moteur à une solution qualifiée, sans palier imposé.</p>
          </aside>
        </section>
      </div>

      <section className="vd-sovereignty" id="plateforme" aria-labelledby="sovereignty-title">
        <div className="vd-sovereignty-copy">
          <span>UNE PLATEFORME, DEUX ESPACES</span>
          <h2 id="sovereignty-title">Le terrain formule.<br />L’expertise qualifie.</h2>
          <p>
            Les entités décrivent leurs conditions réelles d’exploitation. VARIATECH transforme ces données
            en décisions techniques cohérentes, comparables et directement exploitables.
          </p>
          <div className="vd-capability-tags" aria-label="Capacités de la plateforme">
            <span><b>Entité</b><i><strong>Espace Entité</strong>Caractéristiques moteur, environnement, pièces jointes et échéance.</i></span>
            <span><b>Expert</b><i><strong>Espace VARIATECH</strong>Qualification, association produit, priorisation et commentaires.</i></span>
            <span><b>Gamme</b><i><strong>Catalogue VFD</strong>Références, tensions, puissances, protocoles et disponibilités.</i></span>
          </div>
          <Link href="/catalogue" className="vd-story-link">Explorer les solutions <span aria-hidden="true">→</span></Link>
        </div>
        <aside className="vd-milestone" aria-label="Plaque signalétique VARIA Drive">
          <div className="vd-milestone-top"><span>PLAQUE SIGNALÉTIQUE</span><small>IEC / 2026</small></div>
          <p className="vd-milestone-number">400<span>/ 690 V</span></p>
          <h3>Une lecture commune des besoins en entraînement industriel.</h3>
          <p>Les valeurs exactes sont conservées. Aucun palier de puissance n’est imposé à la saisie.</p>
          <div className="vd-milestone-bottom"><span>Recenser</span><span>Qualifier</span><span>Consolider</span></div>
        </aside>
      </section>

      <section className="vd-user-journey" id="parcours">
        <header className="vd-section-heading">
          <div><span>LE PARCOURS</span><h2>Quatre étapes.<br />Une décision claire.</h2></div>
          <p>Un flux simple qui conserve les données techniques, les échanges et le statut du dossier au même endroit.</p>
        </header>
        <div className="vd-journey-grid">
          <article>
            <b aria-hidden="true" />
            <span>Cadrer</span>
            <h3>Identifier l’usage</h3>
            <p>Application, criticité, installation et calendrier donnent le contexte.</p>
          </article>
          <article>
            <b aria-hidden="true" />
            <span>Décrire</span>
            <h3>Documenter le moteur</h3>
            <p>Plaque, tension, puissance et commande sont saisis sans approximation.</p>
          </article>
          <article>
            <b aria-hidden="true" />
            <span>Qualifier</span>
            <h3>Associer la solution</h3>
            <p>L’équipe VARIATECH analyse et propose la référence adaptée.</p>
          </article>
          <article>
            <b aria-hidden="true" />
            <span>Piloter</span>
            <h3>Suivre et consolider</h3>
            <p>Statuts, volumes et exports restent disponibles pour la décision.</p>
          </article>
        </div>
      </section>

      <section className="vd-landing-cta">
        <div>
          <span>PASSER À L’ACTION</span>
          <h2>Transformez un besoin terrain en décision technique.</h2>
        </div>
        <div>
          <Link href="/signup">Créer mon espace <span aria-hidden="true">→</span></Link>
          <Link href="/catalogue" className="vd-cta-secondary">Parcourir le catalogue</Link>
          <small>Accès Entité réservé aux adresses @ocpgroup.ma</small>
        </div>
      </section>

      <footer className="vd-landing-footer">
        <CompanyLogo className="vd-footer-logo" />
        <span>VARIA Drive · Qualification VFD</span>
        <span>© 2026 VARIATECH Solutions</span>
      </footer>
    </main>
  );
}
