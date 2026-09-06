# VARIA Drive

Plateforme interne de recensement, qualification et consolidation des besoins en variateurs de vitesse pour les entités industrielles de Jorf Lasfar.

## Périmètre

- page publique aux couleurs VARIATECH avec catalogue exploratoire, inscription et connexion d’entreprise ;
- portail Entité : saisie libre des caractéristiques VFD, commentaire contextuel à chaque étape, pièces jointes et suivi du workflow ;
- portail VARIATECH : qualification, association d’une référence et consolidation des volumes ;
- catalogue dynamique sans palier de puissance imposé ;
- exports Excel et PDF, fiches de demande et fiches produit téléchargeables ;
- séparation serveur des informations entité et des données partenaire confidentielles ;
- Netlify Database pour les données structurées et Netlify Blobs pour les documents ;
- journal d’audit pour les créations, modifications et transferts de fichiers.

## Développement local

Prérequis : Node.js 22.13 ou plus récent.

```bash
npm install
npx netlify dev
```

`netlify dev` démarre Next.js avec une branche locale de Netlify Database et un espace Blobs isolé. Le mode local permet de créer un compte `@ocpgroup.ma` depuis `/signup`, puis de se connecter avec le mot de passe choisi. Les rattachements pré-provisionnés de `ENTITY_EMAIL_MAP` restent utilisables ; l’administration est accessible séparément sur `/admin`.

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

1. Connecter le dépôt à un projet Netlify.
2. Initialiser Netlify Database ; la migration de `netlify/database/migrations` est appliquée automatiquement lors du déploiement.
3. Définir `SUPER_ADMIN_PASSWORD`, `ENTITY_EMAIL_MAP` et/ou `ENTITY_DOMAIN_MAP` dans les variables d’environnement Netlify. Les comptes entité restent limités au domaine exact `ocpgroup.ma`.
4. Déployer avec `netlify deploy --prod` ou par déploiement continu depuis le dépôt Git.
5. Activer les alertes, définir une politique de conservation des documents et vérifier régulièrement les journaux d’audit.

`ENTITY_EMAIL_MAP` associe une adresse précise à une entité. `ENTITY_DOMAIN_MAP` peut fournir un rattachement par domaine. Sans correspondance, l’entité déclarée lors de l’inscription est utilisée.

Exemple :

```json
{
  "maintenance.laverie@ocpgroup.ma": "OCP — Laverie",
  "methodes.emaphos@ocpgroup.ma": "OCP — EMAPHOS"
}
```

La configuration détaillée et les risques résiduels sont consignés dans [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md).
