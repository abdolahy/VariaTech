import type { Metadata } from "next";
import Link from "next/link";
import { CompanyLogo } from "../components/company-logo";
import { PublicCatalogue } from "../components/public-catalogue";
import { demoCatalogue } from "../../lib/demo-data";
import { publicCatalogueItem } from "../../lib/privacy";

export const metadata: Metadata = {
  title: "Catalogue VARIA Drive",
  description: "Explorez les variateurs VARIATECH par application, tension et caractéristiques industrielles.",
};

export default function CataloguePage() {
  const catalogue = demoCatalogue.map(publicCatalogueItem);
  return (
    <main className="vd-public-catalogue-page">
      <header className="vd-landing-header">
        <Link href="/" className="vd-logo-link" aria-label="VARIATECH Solutions — Accueil"><CompanyLogo className="vd-header-logo" priority /></Link>
        <nav aria-label="Accès plateforme">
          <Link href="/">Accueil</Link>
          <Link href="/signup" className="vd-nav-signup">Créer un compte</Link>
          <Link href="/login" className="vd-nav-primary">Se connecter <span aria-hidden="true">→</span></Link>
        </nav>
      </header>
      <section className="vd-catalogue-intro">
        <div><span>CATALOGUE TECHNIQUE · VARIA DRIVE</span><h1>Choisir commence par comprendre.</h1></div>
        <div><p>Explorez les références publiées par application et tension. Le catalogue fournit une première orientation ; la configuration finale reste qualifiée à partir des conditions exactes de votre installation.</p><Link href="/signup">Déclarer un besoin <span aria-hidden="true">→</span></Link></div>
      </section>
      <section className="vd-catalogue-workbench" aria-label="Catalogue VARIA Drive">
        <PublicCatalogue items={catalogue} />
      </section>
      <footer className="vd-landing-footer"><CompanyLogo className="vd-footer-logo" /><Link href="/">Retour à l’accueil</Link><span>© 2026 VARIATECH Solutions · Engineered for Industry</span></footer>
    </main>
  );
}
