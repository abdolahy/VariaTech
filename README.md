# VARIA Drive — VariaTech

**Projet réalisé par Abdellah Charik dans le cadre de son stage au sein du groupe OCP.**

VARIA Drive est une application web qui recense, qualifie et consolide les besoins en variateurs de vitesse (VFD) des entités industrielles du site de Jorf Lasfar.

> **In English.** VARIA Drive is a web platform built by Abdellah Charik during an internship at OCP Group. Industrial teams at the Jorf Lasfar site describe the variable frequency drives (VFDs) they need through a five-step form, VARIATECH engineers review each request, and the platform consolidates all requests by power, voltage and application so volumes can be planned. It is built with Next.js, TypeScript and PostgreSQL, and hosted on Netlify. The rest of the documentation is in French.

![Page d’accueil de VARIA Drive](docs/previews/connexion.png)

## Le besoin

Un variateur de vitesse se choisit à partir de données précises : plaque du moteur, réseau électrique, mode de commande, environnement. VARIA Drive donne un même formulaire à toutes les entités, un suivi unique à l’équipe de qualification et une vue d’ensemble des volumes à prévoir.

## Fonctionnalités

**Portail Entité** (`/portal`)

- création de compte et connexion avec une adresse `@ocpgroup.ma` ;
- demande de VFD en cinq étapes : besoin, moteur, VFD, commande, installation ;
- saisie des valeurs exactes, sans palier de puissance imposé ;
- photo de la plaque signalétique et pièces jointes (JPG, PNG, WEBP, PDF) ;
- suivi du statut, notifications et export Excel ou PDF.

**Administration VARIATECH** (`/admin`)

- tableau de pilotage de toutes les demandes ;
- contrôle des dossiers et avancement du statut ;
- consolidation par puissance, tension, application, entité et échéance ;
- export Excel, PDF et archive ZIP avec les pièces jointes.

## Aperçu

| Portail Entité | Nouvelle demande |
| --- | --- |
| ![Portail Entité](docs/previews/portail-entite.png) | ![Formulaire de demande](docs/previews/nouvelle-demande.png) |

| Pilotage | Qualification |
| --- | --- |
| ![Pilotage](docs/previews/administration.png) | ![Qualification](docs/previews/qualification-admin.png) |

## Technologies

| Domaine | Outils |
| --- | --- |
| Interface | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| API | Routes Next.js exécutées par Netlify Functions |
| Données | PostgreSQL (Netlify Database) et Netlify Blobs pour les fichiers |
| Exports | `write-excel-file`, `jspdf`, `jszip` |
| Qualité | ESLint, `node:test`, Playwright, GitHub Actions |

## Structure du dépôt

```text
app/                    Pages, routes API et composants
  api/                  Session, inscription, demandes, fichiers, santé
  features/variatech/   Portail Entité et administration
lib/                    Accès aux données, authentification, validation
netlify/database/       Migration PostgreSQL
tests/                  Tests unitaires et tests Playwright
docs/                   Manuels, architecture et captures d’écran
```

## Installation locale

Prérequis : Node.js 22.18 ou plus récent. L’application fonctionne à partir de 22.13, mais les tests unitaires importent directement du TypeScript.

```bash
npm install
cp .env.example .env
npx netlify dev
```

`netlify dev` démarre Next.js avec une base et un espace de fichiers locaux. Créez ensuite un compte depuis `/signup`. L’administration se trouve sur `/admin`.

| Variable | Rôle |
| --- | --- |
| `NETLIFY_DB_URL` ou `NETLIFY_DATABASE_URL` | Connexion PostgreSQL, si elle n’est pas fournie par Netlify |
| `SUPER_ADMIN_PASSWORD` | Mot de passe initial de l’administrateur, 14 caractères au minimum |
| `SUPER_ADMIN_FORCE_RESET` | `1` pour réappliquer ce mot de passe à un compte existant |
| `ENTITY_EMAIL_MAP` | JSON qui associe une adresse à une entité |
| `ENTITY_DOMAIN_MAP` | JSON qui associe un domaine à une entité |

Ne versionnez jamais le fichier `.env`.

## Contrôles

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm test            # build et tests unitaires
npm run test:e2e    # Playwright, avec une base et SUPER_ADMIN_PASSWORD
```

`npm run preview:capture` régénère les captures de `docs/previews`.

## Déploiement

1. Connecter le dépôt à un projet Netlify.
2. Activer Netlify Database. La migration de `netlify/database/migrations` crée les tables.
3. Définir les variables d’environnement ci-dessus.
4. Déployer depuis Git ou avec `netlify deploy --prod`.

Avant une ouverture à de vrais utilisateurs, lire les [actions de production](docs/SECURITY_AUDIT.md#risques-résiduels-et-actions-de-production).

## Documentation

- [Manuel utilisateur](docs/MANUEL_UTILISATEUR.md)
- [Guide administrateur](docs/GUIDE_ADMINISTRATEUR.md)
- [Fonctionnement](docs/FONCTIONNEMENT.md)
- [Architecture de l’interface](docs/FRONTEND_ARCHITECTURE.md) (en anglais)
- [Revue de sécurité](docs/SECURITY_AUDIT.md)
- [Médias](docs/THIRD_PARTY_ASSETS.md)

## Auteur

Abdellah Charik ([@abdolahy](https://github.com/abdolahy)), projet de stage au sein du groupe OCP.
