# VARIA Drive

Plateforme interne de recensement, qualification et consolidation des besoins en variateurs de vitesse pour les entités industrielles de Jorf Lasfar.

## Périmètre

- page publique aux couleurs VARIATECH avec catalogue exploratoire, inscription et connexion d’entreprise ;
- portail Entité : saisie libre des caractéristiques VFD, commentaire contextuel à chaque étape, pièces jointes et suivi du workflow ;
- portail VARIATECH : qualification, association d’une référence et consolidation des volumes ;
- catalogue dynamique sans palier de puissance imposé ;
- exports Excel et PDF, fiches de demande et fiches produit téléchargeables ;
- séparation serveur des informations entité et des données partenaire confidentielles ;
- stockage D1 pour les données structurées et R2 pour les documents ;
- journal d’audit pour les créations, modifications et transferts de fichiers.

## Développement local

Prérequis : Node.js 22.13 ou plus récent.

```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

`npm run dev` applique automatiquement les migrations D1 locales avant de lancer le serveur. Le mode local permet de créer un compte `@ocpgroup.ma` depuis `/signup`, puis de se connecter avec le mot de passe choisi. Les identités pré-provisionnées de `ENTITY_EMAIL_MAP` restent utilisables ; l’administration est accessible séparément sur `/admin`. Les jeux de données de démonstration nécessitent `DEV_SEED_DATA=true`.

## Parcours et documentation

- [Manuel utilisateur](docs/MANUEL_UTILISATEUR.md)
- [Guide administrateur VARIATECH](docs/GUIDE_ADMINISTRATEUR.md)
- [Fonctionnement et architecture](docs/FONCTIONNEMENT.md)
- [Audit de sécurité](docs/SECURITY_AUDIT.md)
- [Licences des médias](docs/THIRD_PARTY_ASSETS.md)
- [Crédits et licences des ressources](docs/THIRD_PARTY_ASSETS.md)

## Aperçu

| Accueil | Inscription | Portail Entité |
| --- | --- | --- |
| ![Accueil](docs/previews/connexion.png) | ![Inscription](docs/previews/inscription.png) | ![Portail Entité](docs/previews/portail-entite.png) |

## Contrôles qualité

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm audit --omit=dev
```

## Mise en production

1. Créer la base D1 et le bucket R2, puis remplacer l’identifiant D1 dans `wrangler.jsonc`.
2. Appliquer les migrations avec `npm run db:apply:remote`.
3. Créer une application Cloudflare Access devant `/signup`, `/login`, `/portal`, `/admin` et toutes les API hors `/api/health`. La page `/` et le contrôle de santé restent publics.
4. Définir `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, `ENTITY_EMAIL_MAP` et/ou `ENTITY_DOMAIN_MAP` dans l’environnement Worker. Les comptes entité sont limités au domaine exact `ocpgroup.ma` par le serveur.
5. Enregistrer `SUPER_ADMIN_PASSWORD` comme secret Worker avec `npx wrangler secret put SUPER_ADMIN_PASSWORD`. Ne jamais le placer dans `wrangler.jsonc` ni dans Git.
6. Conserver `ENVIRONMENT=production` et ne jamais définir `DEV_AUTH_BYPASS` ni `DEV_SEED_DATA` en production.
7. Activer les sauvegardes D1, la rétention R2, les alertes Worker et les règles de limitation de débit Cloudflare.

`ENTITY_EMAIL_MAP` associe une adresse précise à une entité. `ENTITY_DOMAIN_MAP` peut fournir un rattachement par domaine lorsque cette granularité est validée par OCP Group. En production, l’entité déclarée dans le formulaire n’est jamais utilisée comme autorité d’accès.

Exemple :

```json
{
  "maintenance.laverie@ocpgroup.ma": "OCP — Laverie",
  "methodes.emaphos@ocpgroup.ma": "OCP — EMAPHOS"
}
```

La configuration détaillée et les risques résiduels sont consignés dans [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md).
