# Fonctionnement de la plateforme

## Parcours principal

```text
Connexion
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
| `/` et `/login` | Choix de l’espace et démarrage de l’authentification. |
| `/portal` | Portail destiné aux entités. |
| `/admin` | Administration VARIATECH. |
| `/logout` | Fermeture de la session et retour à la connexion. |
| `/api/session` | Identification et rôle de l’utilisateur. |
| `/api/requests` | Liste, création et mise à jour des demandes. |
| `/api/catalogue` | Catalogue filtré selon le rôle. |
| `/api/uploads` | Dépôt, suppression et téléchargement sécurisé des documents. |
| `/api/health` | Vérification de disponibilité. |

## Séparation des rôles

L’identité est validée à partir du jeton Cloudflare Access. Le rôle est déterminé côté serveur :

- une adresse présente dans `VARIATECH_ADMIN_EMAILS` reçoit le rôle `admin` ;
- les autres comptes autorisés reçoivent le rôle `entity` et doivent être associés à une entité ;
- les API vérifient de nouveau le rôle pour chaque opération sensible.

Un demandeur reçoit uniquement les demandes de son entité et une version publique du catalogue. Les propriétés du fabricant partenaire sont supprimées avant sérialisation.

## Données et fichiers

- Cloudflare D1 stocke les demandes, le catalogue, les compteurs, les métadonnées de documents et les journaux d’audit.
- Cloudflare R2 stocke les photos et fichiers PDF.
- Un document est d’abord téléversé, puis rattaché à la demande lors de sa création.
- Le téléchargement vérifie la session, la demande et l’entité avant de lire le contenu R2.

## Fiabilité du formulaire

Chaque soumission utilise une clé d’idempotence unique. Une répétition réseau ne crée donc pas un second dossier. Les fichiers non rattachés sont supprimés lorsque la soumission échoue.

Les validations sont appliquées côté client pour guider l’utilisateur et côté serveur pour protéger les données.

## Exports

Les exports Excel sont de véritables classeurs `.xlsx`. Les rapports PDF sont générés avec pagination et en-tête VARIATECH. Les données partenaires ne sont pas incluses dans les exports de consolidation.

## Sécurité opérationnelle

- authentification Cloudflare Access ;
- autorisation serveur par rôle et entité ;
- vérification d’origine pour les mutations ;
- validation de la taille, du type MIME et de la signature des fichiers ;
- en-têtes de sécurité et interdiction d’intégration en iframe ;
- journalisation des créations, mises à jour, dépôts et téléchargements ;
- données de développement désactivées en production.
