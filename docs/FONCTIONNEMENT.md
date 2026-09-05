# Fonctionnement de la plateforme

## Parcours principal

```text
Inscription / connexion d’entreprise
   ├── /portal  → demandeur Entité
   │                ├── création d’une demande
   │                ├── dépôt des documents
   │                ├── consultation du catalogue
   │                └── suivi du statut
   └── /admin   → administrateur VARIATECH
                    ├── contrôle des informations
                    ├── demande de complément
                    ├── association d’une référence
                    ├── validation technique
                    └── consolidation Excel / PDF
```

## Routes

| Route | Usage |
| --- | --- |
| `/` | Présentation concise de VARIATECH et du parcours Entité. |
| `/catalogue` | Catalogue public assaini, filtrable sans authentification. |
| `/login` | Authentification d’entreprise. |
| `/signup` | Création directe d’un compte entité, liée à l’identité d’entreprise. |
| `/portal` | Portail destiné aux entités. |
| `/admin` | Administration VARIATECH. |
| `/logout` | Fermeture de la session et retour à la connexion. |
| `/api/session` | Connexion par email/mot de passe, création et lecture de la session. |
| `/api/signup` | Création d’un compte après vérification de l’identité et du domaine `ocpgroup.ma`. |
| `/api/requests` | Liste, création et mise à jour des demandes. |
| `/api/catalogue` | Catalogue filtré selon le rôle. |
| `/api/uploads` | Dépôt, suppression et téléchargement sécurisé des documents. |
| `/api/health` | Vérification de disponibilité. |

## Séparation des rôles

En production, l’identité d’entreprise est d’abord validée à partir du jeton Cloudflare Access. L’utilisateur doit ensuite fournir le mot de passe de son compte VARIA Drive. Le rôle est déterminé côté serveur :

- l’adresse `ayoub.louizat@ocpgroup.ma` reçoit le rôle `admin` et son compte est provisionné côté serveur ;
- les comptes `@ocpgroup.ma` inscrits reçoivent le rôle `entity` et leur entité provient d’une correspondance serveur ;
- les API vérifient de nouveau le rôle pour chaque opération sensible.

Un demandeur reçoit uniquement les demandes de son entité et une version publique du catalogue. La page d’accueil applique le même modèle public avant sérialisation : les propriétés du fabricant partenaire ne sont donc jamais envoyées au navigateur public.

## Données et fichiers

- Cloudflare D1 stocke les comptes, demandes, limites de débit, catalogue, compteurs, métadonnées de documents et journaux d’audit.
- Cloudflare R2 stocke les photos et fichiers PDF.
- Un document est d’abord téléversé, puis rattaché à la demande lors de sa création.
- Le téléchargement vérifie la session, la demande et l’entité avant de lire le contenu R2.

## Fiabilité du formulaire

Chaque soumission utilise une clé d’idempotence unique. Une répétition réseau ne crée donc pas un second dossier. Les fichiers non rattachés sont supprimés lorsque la soumission échoue.

Les validations sont appliquées côté client pour guider l’utilisateur et côté serveur pour protéger les données.

Les cinq commentaires d’étape sont validés séparément, limités à 1 500 caractères et stockés avec la demande JSON. Ils restent associés à leur rubrique dans la fiche technique et les exports.

## Exports

Les exports Excel sont de véritables classeurs `.xlsx`. Les rapports PDF sont générés avec pagination et en-tête VARIATECH. Les données partenaires ne sont pas incluses dans les exports de consolidation.

## Sécurité opérationnelle

- double authentification Cloudflare Access et mot de passe VARIA Drive en production ;
- mot de passe dérivé par PBKDF2 et session opaque de huit heures ;
- autorisation serveur par rôle et entité ;
- vérification d’origine pour les mutations ;
- validation de la taille, du type MIME et de la signature des fichiers ;
- en-têtes de sécurité et interdiction d’intégration en iframe ;
- journalisation des créations, mises à jour, dépôts et téléchargements ;
- données de développement désactivées en production.
