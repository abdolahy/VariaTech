import Link from "next/link";
import Image from "next/image";
import { CompanyLogo } from "./company-logo";

type Concept = 1 | 2 | 3;

const routes: Record<Concept, string> = {
  1: "/",
  2: "/concept-2",
  3: "/concept-3",
};

function ConceptSwitch({ active }: { active: Concept }) {
  return (
    <aside className="lp-switch" aria-label="Choisir une direction visuelle">
      <span>3 directions</span>
      <div>
        {([1, 2, 3] as const).map((item) => (
          <Link
            key={item}
            href={routes[item]}
            aria-current={item === active ? "page" : undefined}
          >
            0{item}
          </Link>
        ))}
      </div>
    </aside>
  );
}

function Header({ active, dark = false }: { active: Concept; dark?: boolean }) {
  return (
    <header className={`lp-header ${dark ? "is-dark" : ""}`}>
      <Link
        href={routes[active]}
        aria-label="VARIATECH — Accueil"
        className="lp-brand"
      >
        <CompanyLogo priority className="lp-logo" />
        <span>VARIA Drive</span>
      </Link>
      <nav aria-label="Navigation principale">
        <a href="#solution">Solution</a>
        <a href="#parcours">Parcours</a>
      </nav>
      <div className="lp-header-actions">
        <Link href="/login" className="lp-login">
          Connexion
        </Link>
        <Link href="/signup" className="lp-button">
          Déclarer un besoin <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </header>
  );
}

function Arrow() {
  return <span aria-hidden="true">↗</span>;
}

function ConceptOne() {
  return (
    <main className="lp lp-one">
      <ConceptSwitch active={1} />
      <div className="one-shell">
        <div className="one-atmosphere" aria-hidden="true">
          <Image
            src="/varia-drive-plant.png"
            alt=""
            fill
            priority
            sizes="100vw"
          />
        </div>
        <Header active={1} dark />
        <section className="one-hero">
          <div className="one-copy">
            <p className="lp-eyebrow">
              <i /> Plateforme de qualification VFD
            </p>
            <h1>
              Le bon variateur.
              <br />
              <em>Pour le vrai besoin.</em>
            </h1>
            <p className="one-lede">
              Une plateforme commune aux équipes terrain et aux experts
              VARIATECH pour recenser, qualifier et consolider chaque besoin en
              variation de vitesse.
            </p>
            <div className="lp-actions">
              <Link href="/signup" className="lp-button">
                Créer une demande <Arrow />
              </Link>
            </div>
          </div>
          <div
            className="one-console"
            aria-label="Aperçu d’un dossier de qualification"
          >
            <div className="console-top">
              <span>VARIA / DRIVE</span>
              <b>
                <i /> SYSTÈME ACTIF
              </b>
            </div>
            <div className="console-screen">
              <span>FRÉQUENCE DE SORTIE</span>
              <strong>
                50.00<small>Hz</small>
              </strong>
              <div className="signal">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
            <dl>
              <div>
                <dt>Tension réseau</dt>
                <dd>400 / 690 V</dd>
              </div>
              <div>
                <dt>Puissance moteur</dt>
                <dd>5,5 — 132 kW</dd>
              </div>
              <div>
                <dt>Protocole</dt>
                <dd>Profinet</dd>
              </div>
            </dl>
            <div className="console-status">
              <span>
                Demande <b>#VD-2048</b>
              </span>
              <strong>EN QUALIFICATION</strong>
            </div>
          </div>
        </section>
        <div className="one-proof" aria-label="Points forts">
          <span>
            <b>01</b> Valeurs exactes, sans palier imposé
          </span>
          <span>
            <b>02</b> Données techniques centralisées
          </span>
          <span>
            <b>03</b> Décisions traçables et exportables
          </span>
        </div>
      </div>
      <section className="one-system" id="solution">
        <header>
          <p className="lp-eyebrow dark">
            <i /> Une lecture commune
          </p>
          <h2>
            Du signal terrain
            <br />à la décision technique.
          </h2>
          <p>
            VARIA Drive structure les échanges sans simplifier la réalité
            industrielle. Chaque donnée reste disponible, lisible et
            exploitable.
          </p>
        </header>
        <div className="one-flow" id="parcours">
          {[
            [
              "01",
              "Recenser",
              "L’usage, le moteur et son environnement sont décrits avec leurs valeurs réelles.",
            ],
            [
              "02",
              "Qualifier",
              "Les experts analysent le dossier et demandent les compléments utiles.",
            ],
            [
              "03",
              "Associer",
              "Une référence adaptée est reliée au besoin, avec sa justification technique.",
            ],
            [
              "04",
              "Consolider",
              "Volumes, statuts et échéances deviennent une vision de pilotage commune.",
            ],
          ].map(([n, title, copy]) => (
            <article key={n}>
              <span>{n}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="one-cta">
        <div>
          <p>PRÊT À QUALIFIER VOTRE BESOIN ?</p>
          <h2>Commencez par les données qui comptent.</h2>
        </div>
        <Link href="/signup">
          Ouvrir un espace Entité <Arrow />
        </Link>
      </section>
      <Footer />
    </main>
  );
}

function ConceptTwo() {
  return (
    <main className="lp lp-two">
      <div className="two-shell">
        <Header active={1} />
        <section className="two-hero">
          <div className="two-index">
            <span>01—04</span>
            <i />
          </div>
          <div className="two-copy">
            <p className="lp-eyebrow dark">
              <i /> VARIA Drive / Jorf Lasfar
            </p>
            <h1>
              Chaque moteur a<br />
              une histoire précise.
            </h1>
            <p>
              VARIA Drive donne aux équipes industrielles un langage commun pour
              transformer une réalité terrain en choix de variateur fiable.
            </p>
            <div className="lp-actions">
              <Link href="/signup" className="lp-button">
                Raconter mon besoin <Arrow />
              </Link>
            </div>
          </div>
          <aside className="two-media">
            <div className="two-photo">
              <Image
                src="/varia-drive-plant.png"
                alt="Technicien inspectant des armoires de variateurs dans une installation industrielle"
                fill
                priority
                sizes="340px"
              />
              <span>
                <i /> SITE EN LIGNE
              </span>
            </div>
            <div className="two-note">
              <span>LE PRINCIPE</span>
              <p>
                On ne choisit pas une puissance dans une liste. On décrit
                l’installation telle qu’elle existe.
              </p>
              <div>
                <strong>400 V</strong>
                <small>Tension réelle</small>
              </div>
              <div>
                <strong>37 kW</strong>
                <small>Puissance plaque</small>
              </div>
            </div>
          </aside>
        </section>
      </div>
      <section className="two-story" id="solution">
        <div className="two-statement">
          <span>
            Une plateforme.
            <br />
            Deux expertises.
          </span>
          <h2>
            Le terrain connaît la machine.
            <br />
            <em>VARIATECH connaît la solution.</em>
          </h2>
        </div>
        <div className="two-columns">
          <article>
            <span>ESPACE ENTITÉ</span>
            <h3>Décrire sans approximation.</h3>
            <p>
              Usage, plaque moteur, réseau, environnement, commande, pièces
              jointes et calendrier : toute l’information utile reste au même
              endroit.
            </p>
            <Link href="/signup">
              Créer mon espace <Arrow />
            </Link>
          </article>
          <article>
            <span>ESPACE VARIATECH</span>
            <h3>Décider avec le contexte.</h3>
            <p>
              Qualification, commentaires détaillés et consolidation des
              volumes donnent une décision argumentée et traçable.
            </p>
            <Link href="/login">
              Accéder à la plateforme <Arrow />
            </Link>
          </article>
        </div>
      </section>
      <section className="two-steps" id="parcours">
        <header>
          <span>LE PARCOURS</span>
          <h2>
            Simple à suivre.
            <br />
            Rigoureux par nature.
          </h2>
        </header>
        <ol>
          <li>
            <b>01</b>
            <span>
              <strong>Cadrer</strong>
              <small>Application & criticité</small>
            </span>
            <i>→</i>
          </li>
          <li>
            <b>02</b>
            <span>
              <strong>Documenter</strong>
              <small>Moteur & installation</small>
            </span>
            <i>→</i>
          </li>
          <li>
            <b>03</b>
            <span>
              <strong>Qualifier</strong>
              <small>Analyse & référence</small>
            </span>
            <i>→</i>
          </li>
          <li>
            <b>04</b>
            <span>
              <strong>Piloter</strong>
              <small>Statut & consolidation</small>
            </span>
          </li>
        </ol>
      </section>
      <section className="two-cta">
        <p>
          Une donnée exacte aujourd’hui.
          <br />
          <strong>Une meilleure décision demain.</strong>
        </p>
        <Link href="/signup">
          Déclarer un besoin <Arrow />
        </Link>
      </section>
      <Footer />
    </main>
  );
}

function ConceptThree() {
  return (
    <main className="lp lp-three">
      <div className="three-shell">
        <div className="three-atmosphere" aria-hidden="true">
          <Image
            src="/varia-drive-vfd.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
          />
        </div>
        <Header active={3} dark />
        <section className="three-hero">
          <div className="three-copy">
            <p className="lp-eyebrow">
              <i /> Industrial drive intelligence
            </p>
            <h1>
              Du besoin
              <br />
              <span>à la bonne fréquence.</span>
            </h1>
            <p>
              Recensez les données terrain. Qualifiez avec les experts.
              Consolidez les besoins VFD de Jorf Lasfar dans un seul système.
            </p>
            <div className="lp-actions">
              <Link href="/signup" className="lp-button">
                Lancer une demande <Arrow />
              </Link>
            </div>
          </div>
        </section>
      </div>
      <section className="three-path" id="solution">
        <div id="parcours">
          <span>DU TERRAIN À LA DÉCISION</span>
          <h2>
            4 étapes.
            <br />0 donnée perdue.
          </h2>
        </div>
        <ol>
          <li>
            <b>01</b> Cadrer l’usage
          </li>
          <li>
            <b>02</b> Décrire le moteur
          </li>
          <li>
            <b>03</b> Qualifier la demande
          </li>
          <li>
            <b>04</b> Piloter les volumes
          </li>
        </ol>
      </section>
      <section className="three-cta">
        <span>VARIA / DRIVE</span>
        <h2>
          Votre prochain besoin
          <br />
          commence ici.
        </h2>
        <Link href="/signup">
          Créer une demande <Arrow />
        </Link>
      </section>
      <Footer dark />
    </main>
  );
}

function Footer({ dark = false }: { dark?: boolean }) {
  return (
    <footer className={`lp-footer ${dark ? "is-dark" : ""}`}>
      <CompanyLogo className="lp-logo" />
      <span>VARIA Drive · Qualification VFD</span>
      <span>© 2026 VARIATECH Solutions</span>
    </footer>
  );
}

export function LandingPage({ concept = 1 }: { concept?: Concept }) {
  if (concept === 2) return <ConceptTwo />;
  if (concept === 3) return <ConceptThree />;
  return <ConceptOne />;
}
