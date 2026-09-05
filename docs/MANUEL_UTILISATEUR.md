# Manuel utilisateur — VARIA Drive

Ce manuel décrit le parcours destiné aux entités de Jorf Lasfar : connexion, création d’une demande VFD, consultation du catalogue et suivi du traitement.

![Page de connexion VARIA Drive](previews/connexion-entite.png)

## 1. Accéder au portail

1. Ouvrir l’adresse de VARIA Drive communiquée par VARIATECH.
2. Sélectionner **Se connecter**.
3. Saisir l’adresse professionnelle et le mot de passe VARIA Drive.
4. Vérifier que le nom et l’entité affichés dans le menu correspondent au demandeur.

Si aucun compte VARIA Drive n’existe encore, sélectionner **Créer un compte**. L’inscription accepte uniquement une adresse se terminant exactement par `@ocpgroup.ma`, demande un mot de passe robuste et crée immédiatement le compte. Le mot de passe n’est jamais conservé en clair : seul son dérivé cryptographique avec sel aléatoire est stocké.

L’adresse directe du portail est `/portal`. Un compte VARIATECH administrateur doit utiliser `/admin`.

## 2. Comprendre la page d’accueil

Avant la connexion, la page publique présente le positionnement industriel de VARIATECH, le jalon du prototype 5 kW et le parcours de déclaration. Le catalogue exploratoire dispose de sa propre page `/catalogue`, accessible depuis l’en-tête et le héros. Les informations confidentielles des partenaires n’y apparaissent pas.

![Vue d’ensemble du portail Entité](previews/portail-entite.png)

La vue d’ensemble présente :

- le nombre de demandes actives ;
- le nombre total de VFD recensés ;
- la puissance cumulée, calculée avec les quantités ;
- les demandes déjà validées ;
- les demandes récentes et leur statut.

Les valeurs de puissance sont celles saisies par les demandeurs. Aucun palier de puissance n’est imposé.

## 3. Créer une demande VFD

Cliquer sur **Nouvelle demande** puis compléter les cinq étapes.

Chaque étape comprend un champ **Commentaire** facultatif. Utiliser ce champ pour conserver l’explication au même endroit que les données concernées ; les cinq commentaires sont ensuite visibles dans la fiche de qualification et dans les exports. Le champ **Commentaires complémentaires** de la dernière étape reste réservé à une synthèse générale.

### Étape 1 — Besoin

Renseigner le site, l’atelier, l’unité, les coordonnées du demandeur, le tag et la désignation de l’équipement. Sélectionner ensuite l’application et la nature du besoin.

### Étape 2 — Moteur

Recopier les valeurs de la plaque signalétique :

- puissance en kW ;
- tension en V ;
- courant en A ;
- fréquence et vitesse ;
- type et nombre de moteurs.

La photo de la plaque signalétique est obligatoire. Les formats acceptés sont JPG, PNG, WEBP et PDF, avec une taille maximale de 8 Mo.

### Étape 3 — VFD

Décrire le réseau et le variateur attendu : tensions d’alimentation et de sortie, courant requis, plage de fréquence, surcharge, régime de neutre, longueur de câble et équipements de filtrage.

### Étape 4 — Commande

Préciser le mode de commande, le protocole de communication, l’automate ou le DCS associé ainsi que les signaux nécessaires.

### Étape 5 — Installation

Renseigner les conditions d’ambiance, l’indice IP, les dimensions disponibles, la quantité, la criticité et la date souhaitée. Ajouter si nécessaire les photos d’installation et les schémas électriques.

Cliquer sur **Soumettre la demande**. Une référence au format `VFD-AAAA-NNNN` confirme l’enregistrement.

## 4. Suivre une demande

Ouvrir **Mes demandes**, utiliser la recherche ou les filtres, puis sélectionner une ligne.

La fiche contient :

- les spécifications techniques ;
- les documents joints, téléchargeables individuellement ;
- l’historique du dossier ;
- le statut et la date de dernière mise à jour ;
- une fiche PDF téléchargeable.

### Signification des statuts

| Statut | Signification |
| --- | --- |
| Soumise | La demande a été transmise. |
| En vérification | Les informations sont contrôlées. |
| Complément requis | Une information ou une pièce doit être ajoutée. |
| Qualification technique | VARIATECH analyse la solution adaptée. |
| Solution proposée | Une référence VARIATECH est associée. |
| Validée | Les spécifications sont validées. |
| Offre préparée | La préparation commerciale est terminée. |
| Commande confirmée | La commande a été obtenue. |
| Clôturée | Le traitement du dossier est terminé. |

## 5. Consulter le catalogue

Le catalogue peut être filtré par tension, disponibilité, référence ou application. La puissance affichée est une caractéristique de la référence et ne limite pas la saisie d’une demande.

Depuis une fiche produit, il est possible de :

- consulter les caractéristiques nominales ;
- vérifier les protocoles et options ;
- télécharger la fiche produit PDF ;
- créer un besoin associé.

Les références, coûts et délais du fabricant partenaire ne sont jamais visibles dans le portail Entité.

## 6. Exporter ses demandes

Dans **Mes demandes**, les résultats filtrés peuvent être exportés :

- au format Excel `.xlsx` pour le traitement des données ;
- au format PDF pour partage ou archivage.

## 7. Bonnes pratiques de saisie

- utiliser le tag exact présent sur les schémas et l’équipement ;
- recopier les valeurs de la plaque sans arrondir ;
- joindre une photo lisible et cadrée ;
- distinguer la tension moteur de la tension du réseau ;
- indiquer les contraintes d’arrêt, d’encombrement et d’environnement ;
- vérifier la quantité et la date souhaitée avant soumission.

## 8. Assistance et déconnexion

Le lien **Centre d’aide** ouvre un message destiné au support VARIATECH. Le lien **Se déconnecter** ferme la session d’entreprise.

En cas d’accès refusé, vérifier que le bon espace a été choisi et que le compte professionnel est rattaché à une entité autorisée.
