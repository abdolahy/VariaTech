# Guide administrateur VARIATECH

Ce guide concerne les utilisateurs autorisés à qualifier les demandes et à consolider les besoins.

![Vue d’ensemble de l’administration VARIATECH](previews/administration.png)

## 1. Accès administrateur

L’administration est accessible à l’adresse `/admin`. Le super-administrateur s’y connecte avec son mot de passe VARIA Drive.

Un compte Entité qui tente d’ouvrir cette adresse reçoit un refus d’accès. Les contrôles d’autorisation sont également appliqués par les API ; ils ne reposent pas uniquement sur l’interface.

## 2. Pilotage

La page **Pilotage** regroupe :

- les demandes à vérifier ;
- les demandes en qualification ;
- les compléments attendus ;
- les demandes validées et les commandes confirmées.

**Ouvrir la file** mène à la liste des demandes. Les boutons **Exporter Excel** et **Exporter PDF** produisent un rapport, et **Télécharger toutes les commandes** une archive ZIP avec les pièces jointes.

## 3. Qualification d’une demande

1. Ouvrir **Qualification**.
2. Rechercher la référence, le tag, l’entité ou l’application.
3. Ouvrir le dossier.
4. Contrôler les informations moteur, VFD, commande et installation.
5. Consulter les documents transmis.
6. Choisir la prochaine étape dans **Traitement de la demande**.

Le choix **Complément requis** signale à l’entité qu’une information manque. Chaque modification est enregistrée et visible par l’entité.

![Liste des demandes à qualifier](previews/qualification-admin.png)

## 4. Consolidation

La page **Consolidation** regroupe les demandes selon la puissance exacte, la tension et l’application. Elle présente la quantité totale, la puissance cumulée, la première échéance et les entités concernées. Des répartitions complémentaires couvrent la puissance exacte, la tension, l’application, l’entité et le trimestre souhaité. Les indicateurs suivent aussi les nouveaux équipements, les remplacements, les urgences, les validations et les commandes.

- **Exporter Excel** produit un classeur `.xlsx` composé des lignes consolidées actuellement filtrées et d’un onglet de spécifications détaillées.
- **Exporter PDF** produit la synthèse et son annexe technique sous forme de rapport paginé adapté au partage.
- **Télécharger toutes les commandes** produit une archive ZIP avec un fichier CSV, les fiches et les pièces jointes.

## 5. Gestion des accès

La production s’appuie sur Netlify et les variables suivantes :

- `SUPER_ADMIN_PASSWORD` : secret du compte super-administrateur, jamais stocké dans Git ;
- `SUPER_ADMIN_FORCE_RESET` : `1` pour réappliquer ce mot de passe à un compte existant ;
- `ENTITY_EMAIL_MAP` : correspondance entre email et entité ;
- `ENTITY_DOMAIN_MAP` : rattachement serveur facultatif d’un domaine à une entité.

Le domaine accepté est fixé à `ocpgroup.ma`. Le compte super-administrateur est créé côté serveur à partir du secret `SUPER_ADMIN_PASSWORD`. La création d’administrateurs supplémentaires nécessite une évolution contrôlée du provisionnement et ne peut pas être déclenchée depuis l’inscription publique.

Après toute modification des accès, vérifier les deux cas : connexion autorisée et accès refusé.

## 6. Contrôles d’exploitation

- vérifier régulièrement les journaux d’audit ;
- surveiller les fonctions, Netlify Database et Netlify Blobs ;
- tester la restauration des sauvegardes ;
- retirer immédiatement un compte qui change de fonction ;
- contrôler les variables d’environnement de production ;
- vérifier que les migrations Netlify Database sont incluses avant une nouvelle version applicative.
