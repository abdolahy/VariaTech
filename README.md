# VARIA Drive

Plateforme interne de recensement, qualification et consolidation des besoins en variateurs de vitesse pour les entités industrielles de Jorf Lasfar.

## Périmètre

- portail Entité : saisie libre des caractéristiques VFD, pièces jointes et suivi du workflow ;
- portail VARIATECH : qualification, association d’une référence et consolidation des volumes ;
- catalogue dynamique sans palier de puissance imposé ;
- séparation serveur des informations entité et des données partenaire confidentielles ;
- stockage D1 pour les données structurées et R2 pour les documents ;
- journal d’audit pour les créations, modifications et transferts de fichiers.

Le sujet Stagiaire 2 reste volontairement séparé. Aucun échange de données n’est activé avec ce périmètre.

## Développement local

Prérequis : Node.js 22.13 ou plus récent.

```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

Le mode local utilise une identité de test. Le bouton de changement de profil n’existe que lorsque `ENVIRONMENT=development` et `DEV_AUTH_BYPASS=true`. Les jeux de données de démonstration nécessitent également `DEV_SEED_DATA=true`.

## Contrôles qualité

```bash
npm run lint
npm run typecheck
npm test
npm audit --omit=dev
```

## Mise en production

1. Créer la base D1 et le bucket R2, puis remplacer l’identifiant D1 dans `wrangler.jsonc`.
2. Appliquer les migrations avec `npm run db:apply:remote`.
3. Créer une application Cloudflare Access devant tout le domaine de la plateforme.
4. Définir `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, `VARIATECH_ADMIN_EMAILS`, `ALLOWED_EMAIL_DOMAINS` et `ENTITY_EMAIL_MAP` dans l’environnement Worker.
5. Conserver `ENVIRONMENT=production` et ne jamais définir `DEV_AUTH_BYPASS` ni `DEV_SEED_DATA` en production.
6. Activer les sauvegardes D1, la rétention R2, les alertes Worker et les règles de limitation de débit Cloudflare.

`ENTITY_EMAIL_MAP` associe chaque email autorisé à une entité précise. Un compte non associé est refusé afin d’éviter tout partage involontaire entre entités.

Exemple :

```json
{
  "maintenance.laverie@ocp.ma": "OCP — Laverie",
  "methodes.emaphos@ocp.ma": "OCP — EMAPHOS"
}
```

La configuration détaillée et les risques résiduels sont consignés dans [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md).
