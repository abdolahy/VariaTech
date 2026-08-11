# Revue de sécurité et de stabilité

Date de revue : 11 août 2026  
Périmètre : interface web, routes API, authentification, autorisations, validation, pièces jointes, persistance, dépendances et configuration Worker.

## Résultat

Les défauts critiques relevés dans la première version ont été corrigés : le rôle n’est plus choisi librement dans le navigateur, les données partenaire sont filtrées sur le serveur et aucun enregistrement n’est simulé lorsque l’API échoue. La compilation, le typage, le lint et les tests automatisés passent. L’audit des dépendances exécutées en production ne signale aucune vulnérabilité connue.

La plateforme ne doit cependant pas être ouverte sur un domaine d’entreprise avant la configuration de Cloudflare Access, des bindings D1/R2 et des protections d’exploitation listées plus bas.

## Corrections appliquées

### Contrôle d’accès

- vérification cryptographique du JWT Cloudflare Access, avec contrôle strict de l’émetteur, de l’audience et de l’algorithme RS256 ;
- liste explicite des administrateurs ;
- rattachement obligatoire de chaque compte entité via `ENTITY_EMAIL_MAP` ;
- autorisation administrateur vérifiée côté serveur pour toute modification du workflow ;
- données d’une entité limitées à son périmètre ;
- mode de test impossible lorsque `ENVIRONMENT` n’est pas égal à `development`.

### Confidentialité

- suppression serveur des références fabricant, coûts, délais, garanties, niveau d’intégration et disponibilité des pièces pour les comptes entité ;
- réponses API non mises en cache ;
- messages d’erreur publics sans trace technique interne, avec identifiant de support ;
- catalogue partenaire visible uniquement par le rôle administrateur.

### Entrées et pièces jointes

- validation serveur exhaustive des textes, choix, nombres, plages électriques, dates, indice IP et listes d’options ;
- taille maximale de 8 Mo par fichier et 12 pièces par demande ;
- formats limités à JPEG, PNG, WEBP et PDF ;
- cohérence vérifiée entre extension, type MIME et signature binaire ;
- clés R2 aléatoires, sans réutilisation du nom d’origine ;
- rattachement d’un document à son propriétaire et usage unique lors de la création d’une demande ;
- téléchargement autorisé uniquement pour l’entité propriétaire ou un administrateur ;
- nettoyage des documents déjà transférés lorsque la soumission échoue ;
- documents servis comme pièces jointes, sans affichage actif dans le navigateur.

### Intégrité et traçabilité

- références de demande générées par compteur atomique ;
- clé d’idempotence par soumission pour éviter les doublons lors d’une coupure réseau ou d’un nouvel essai ;
- validation de l’existence d’une référence catalogue avant association ;
- index de recherche sur statuts, entités, dates, puissances et demandeurs ;
- journal d’audit pour les demandes, changements de statut, transferts et suppressions temporaires ;
- données de démonstration désactivées par défaut et interdites en production.

### Protection HTTP et robustesse

- CSP, interdiction d’intégration en iframe, HSTS sur HTTPS, `nosniff`, politique de référent strict et restrictions des fonctions navigateur ;
- contrôle d’origine et en-tête obligatoire pour les requêtes de mutation ;
- limite de taille sur les corps JSON et délai client de 20 secondes ;
- états d’erreur, chargement et page introuvable dédiés ;
- endpoint de santé D1 minimal ;
- suppression des faux boutons et des actions silencieuses ;
- exports Excel et PDF générés dans le navigateur, sans transmission vers un service tiers.

## Vérifications effectuées

| Contrôle | Résultat |
| --- | --- |
| TypeScript strict | Conforme |
| ESLint, React et accessibilité | Conforme |
| Build de production | Conforme |
| Tests de rendu et en-têtes de sécurité | Conforme |
| Audit npm des dépendances de production | 0 vulnérabilité |
| Accès admin depuis un compte entité | Refusé, HTTP 403 |
| Mutation sans en-tête de vérification | Refusée, HTTP 403 |
| Champs partenaire reçus par une entité | Aucun |
| Fichier dont la signature est falsifiée | Refusé, HTTP 415 |
| Réutilisation d’une pièce jointe déjà liée | Refusée, HTTP 400 |
| Création complète avec pièce jointe valide | Conforme, HTTP 201 |
| Répétition d’une soumission après coupure | Même référence retournée, aucun doublon |

## Risques résiduels et actions de production

1. **Identité et domaine.** Créer l’application Cloudflare Access, renseigner son audience et publier le domaine seulement après un test avec un compte entité et un compte administrateur réels.
2. **Protection contre les abus.** Ajouter des règles Cloudflare WAF/rate limiting sur `/api/uploads`, `/api/requests` et `/api/session`. La limitation doit s’appuyer sur l’identité Access et l’adresse source.
3. **Analyse antivirus.** Les fichiers sont validés par format, taille et signature puis servis en pièce jointe. Ajouter une quarantaine et une analyse antivirus des PDF et images avant une ouverture à grande échelle.
4. **Sauvegarde.** Configurer la restauration D1, la rétention R2, un test de restauration trimestriel et une politique de conservation validée par VARIATECH.
5. **Supervision.** Relier les erreurs Worker et les réponses 5xx à une alerte d’exploitation, sans envoyer le contenu technique ou les documents à un tiers non approuvé.
6. **CSP.** Le runtime Vinext nécessite encore des scripts d’amorçage en ligne. La CSP autorise donc `unsafe-inline` pour les scripts. Revoir ce point lors d’une mise à niveau du runtime permettant des nonces stricts.
7. **Outil de build.** L’audit complet relève deux avis de sévérité élevée dans `image-size`, dépendance indirecte de Vinext utilisée uniquement pendant le développement/build. Elle n’appartient pas aux dépendances de production et la route d’optimisation d’image n’est pas exposée. Mettre à niveau dès qu’une version corrigée compatible est publiée.

## Critères de mise en ligne

La mise en ligne est autorisée lorsque les points 1, 2, 4 et 5 ci-dessus sont configurés, que `npm audit --omit=dev` reste à zéro et qu’un test d’isolation confirme qu’une entité ne peut lire ni les demandes d’une autre entité ni les données partenaire.
