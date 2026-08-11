# Guide administrateur VARIATECH

Ce guide concerne les utilisateurs autorisés à qualifier les demandes et à consulter les données internes du partenariat industriel.

![Vue d’ensemble de l’administration VARIATECH](previews/administration.png)

## 1. Accès administrateur

L’administration est accessible à l’adresse `/admin`. L’identité doit être présente dans la variable sécurisée `VARIATECH_ADMIN_EMAILS`.

Un compte Entité qui tente d’ouvrir cette adresse reçoit un refus d’accès. Les contrôles d’autorisation sont également appliqués par les API ; ils ne reposent pas uniquement sur l’interface.

## 2. Pilotage

La page **Pilotage** regroupe :

- le volume total de VFD ;
- la puissance cumulée ;
- les besoins prioritaires ;
- les commandes confirmées ;
- la répartition par statut et par tension ;
- les dossiers nécessitant une action.

Les boutons **Exporter Excel** et **Exporter PDF** produisent un rapport directement exploitable.

## 3. Qualification d’une demande

1. Ouvrir **Qualification**.
2. Rechercher la référence, le tag, l’entité ou l’application.
3. Ouvrir le dossier.
4. Contrôler les informations moteur, VFD, commande et installation.
5. Consulter les documents transmis.
6. Choisir la prochaine étape du workflow.
7. Associer une référence dans **Solution VARIATECH**.
8. Valider les spécifications lorsque le dossier est complet.

Le bouton **Demander un complément** place la demande au statut correspondant. La modification est enregistrée et visible par l’entité.

## 4. Données partenaire confidentielles

Les informations suivantes sont réservées à l’administration :

- référence et modèle du fabricant partenaire ;
- coût d’achat ;
- délai et garantie fournisseur ;
- niveau d’intégration ;
- disponibilité des pièces de rechange.

Ces champs sont supprimés côté serveur avant toute réponse envoyée à un compte Entité. Il ne faut pas les recopier dans les commentaires publics ou les documents destinés aux demandeurs.

## 5. Consolidation

La page **Consolidation** regroupe les demandes selon la puissance exacte, la tension et l’application. Elle présente également les volumes par entité.

- **Exporter Excel** produit un classeur `.xlsx` avec en-têtes, filtres visuels et valeurs numériques.
- **Exporter PDF** produit une synthèse paginée adaptée au partage.

Les exports standards excluent les données confidentielles du fabricant partenaire.

## 6. Référentiel produit

La page **Référentiel** contient les références VARIATECH avec leurs caractéristiques nominales, statuts, applications et options. La fiche PDF téléchargée depuis l’administration peut inclure les données internes d’équivalence ; elle doit donc rester dans le périmètre VARIATECH.

## 7. Gestion des accès

La production s’appuie sur Cloudflare Access et les variables suivantes :

- `CF_ACCESS_TEAM_DOMAIN` : domaine de l’organisation Access ;
- `CF_ACCESS_AUD` : audience de l’application ;
- `VARIATECH_ADMIN_EMAILS` : liste des administrateurs ;
- `ALLOWED_EMAIL_DOMAINS` : domaines autorisés pour les entités ;
- `ENTITY_EMAIL_MAP` : correspondance entre email et entité.

Après toute modification des accès, vérifier les deux cas : connexion autorisée et accès refusé.

## 8. Contrôles d’exploitation

- vérifier régulièrement les journaux d’audit ;
- surveiller les erreurs Worker et la consommation D1/R2 ;
- tester la restauration des sauvegardes ;
- retirer immédiatement un compte qui change de fonction ;
- conserver `DEV_AUTH_BYPASS` et `DEV_SEED_DATA` absents de la production ;
- appliquer les migrations avant une nouvelle version applicative.
