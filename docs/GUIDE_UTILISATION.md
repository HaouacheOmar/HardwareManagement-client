# Guide d'utilisation — Parc IT

Guide pas à pas des cas d'usage de l'application de gestion du parc
informatique : organisation, catalogue, mouvements de stock et suivi
d'exploitation.

- **Public** : administrateurs IT, gestionnaires de stock, employés.
- **Données de démonstration** : voir [`DONNEES_DEMO.md`](./DONNEES_DEMO.md).
- **URL locale** : `http://127.0.0.1:5173` (le backend doit tourner sur
  `http://127.0.0.1:8000`).

---

## Sommaire

1. [Se connecter et s'orienter](#1-se-connecter-et-sorienter)
2. [Rôles et permissions](#2-rôles-et-permissions)
3. [Cas d'usage](#3-cas-dusage)
   - [UC-01 Gérer les départements](#uc-01--gérer-les-départements)
   - [UC-02 Gérer les employés](#uc-02--gérer-les-employés)
   - [UC-03 Créer un type d'équipement et ses compatibilités](#uc-03--créer-un-type-déquipement-et-ses-compatibilités)
   - [UC-04 Créer un type de consommable](#uc-04--créer-un-type-de-consommable)
   - [UC-05 Gérer une fiche équipement](#uc-05--gérer-une-fiche-équipement)
   - [UC-06 Enregistrer un approvisionnement](#uc-06--enregistrer-un-approvisionnement)
   - [UC-07 Affecter des équipements à un département](#uc-07--affecter-des-équipements-à-un-département)
   - [UC-08 Doter un département en consommables](#uc-08--doter-un-département-en-consommables)
   - [UC-09 Installer un consommable sur un équipement](#uc-09--installer-un-consommable-sur-un-équipement)
   - [UC-09 bis Installer un équipement (supervision SNMP)](#uc-09-bis--installer-un-équipement-supervision-snmp)
   - [UC-10 Retirer un consommable](#uc-10--retirer-un-consommable)
   - [UC-11 Enregistrer un relevé de compteur](#uc-11--enregistrer-un-relevé-de-compteur)
   - [UC-12 Déclarer un retour de consommable](#uc-12--déclarer-un-retour-de-consommable)
   - [UC-13 Diagnostiquer et clôturer un retour](#uc-13--diagnostiquer-et-clôturer-un-retour)
   - [UC-14 Consulter le tableau de bord](#uc-14--consulter-le-tableau-de-bord)
   - [UC-14 bis Consulter ses notifications](#uc-14-bis--consulter-ses-notifications)
   - [UC-15 Modifier son profil / son mot de passe](#uc-15--modifier-son-profil--son-mot-de-passe)
4. [Parcours complet de bout en bout](#4-parcours-complet-de-bout-en-bout)
5. [Règles métier et transitions](#5-règles-métier-et-transitions)
6. [Dépannage](#6-dépannage)

---

## 1. Se connecter et s'orienter

### Connexion

1. Ouvrir `http://127.0.0.1:5173`.
2. Saisir l'**adresse email** et le **mot de passe**.
3. Cliquer sur **Se connecter**.

Après connexion, l'application ouvre le **Tableau de bord**. La session repose
sur des cookies JWT `HttpOnly` : aucun jeton n'est visible en JavaScript, et un
rafraîchissement est tenté automatiquement en cas d'expiration.

### Déconnexion

Cliquer sur son **nom/avatar en haut à droite**, puis **Se déconnecter**.

### Repères de l'interface

| Élément | Rôle |
| --- | --- |
| Barre latérale | Navigation par sections : Général, Organisation, Catalogue, Mouvements, Suivi d'exploitation. Les entrées non autorisées sont masquées. |
| En-tête de page | Titre, sous-titre et bouton d'action principal (« Nouveau… », « Nouvel… », « Déclarer un retour »…). |
| Barre de recherche | Filtre la liste, avec un léger délai (debounce) avant l'appel API. |
| Filtres | Listes déroulantes (statut, catégorie, modèle, département, traçabilité…) et filtre **Période** (Du / Au) sur les historiques datés. |
| Tableau | Colonnes triables selon l'écran ; icônes d'action à droite (consulter, modifier, changer le statut, PDF…). |
| Pagination | En bas de tableau, avec le nombre total d'éléments. |
| Modale | Formulaire de création/édition ; **Annuler** ferme sans enregistrer, le bouton principal valide. |
| Toast | Confirmation verte en haut à droite après une action réussie. |
| Bandeau rouge | Erreur métier ou erreur de champ dans la modale. |

> **Important** : les listes du catalogue peuvent mettre plusieurs secondes à
> charger en développement si Redis n'est pas démarré. Attendre la fin du
> chargement avant de conclure à une erreur.

### Filtrer un historique par période

Le filtre **Période** est disponible sur les écrans datés : approvisionnements,
affectations, dotations, installations, relevés de compteurs, retours et
équipements (date d'acquisition).

1. Renseigner **Du** et/ou **Au** : les deux bornes sont **inclusives** et
   peuvent être utilisées séparément.
2. La liste et le compteur se recalculent immédiatement ; la pagination revient
   à la première page.
3. Cliquer sur la croix pour effacer la période.

Pour les **relevés de compteurs**, le filtre retient les relevés dont la
période chevauche l'intervalle demandé. Pour les autres écrans, il porte sur la
date de l'opération (mouvement, affectation, dotation, installation, retour)
ou, pour les équipements, sur la date d'acquisition.

### Filtrer par département

Sur **Affectations** et **Dotations**, la liste déroulante **Tous les
départements** restreint la liste au **département bénéficiaire** (le
destinataire du bon). Le filtre se combine avec la période et se réinitialise
avec l'option « Tous les départements ».

---

## 2. Rôles et permissions

| Capacité | Administrateur IT (`IT`) | Gestionnaire de stock (`IT`) | Employé |
| --- | :---: | :---: | :---: |
| Voir le tableau de bord | ✅ | ✅ | ✅ (périmètre) |
| Accéder au catalogue | ✅ | ✅ | ❌ |
| Gérer départements et employés | ✅ | ❌ | ❌ |
| Créer/modifier le catalogue | ✅ | ✅ | ❌ |
| Enregistrer un approvisionnement | ✅ | ✅ | ❌ |
| Créer une affectation / dotation | ✅ | ✅ | ❌ |
| Consulter les affectations / dotations | ✅ | ✅ | ✅ (destinataire) |
| Consulter ses notifications | ✅ | ✅ | ✅ (son département) |
| Installer un consommable | ✅ | ✅ | ✅ (son département) |
| Installer un équipement (SNMP) | ✅ | ✅ | ✅ (son département) |
| Retirer un consommable | ✅ | ✅ | ❌ |
| Enregistrer un relevé | ✅ | ✅ | ✅ (ses équipements) |
| Déclarer un retour | ✅ | ✅ | ✅ |
| Diagnostiquer un retour | ✅ | ✅ | ❌ |
| Consulter son profil / changer son mot de passe | ✅ | ✅ | ✅ |

> Les boutons d'action ne s'affichent que si le rôle le permet. Une URL saisie
> manuellement sur une page interdite affiche **« Accès restreint »**.

---

## 3. Cas d'usage

### UC-01 — Gérer les départements

**Qui** : administrateur IT.
**Où** : *Organisation → Départements*.

**Créer**

1. Cliquer sur **Nouveau département**.
2. Renseigner le **Nom du département** (ex. « Direction Générale »).
3. Renseigner le **Code** (ex. `DG`) : il est normalisé en majuscules par le
   serveur et doit être unique.
4. Cliquer sur **Créer le département**.

**Modifier**

1. Cliquer sur l'icône crayon de la ligne.
2. Ajuster le nom ou le code, puis **Enregistrer**.

**Résultat** : le département est disponible dans les formulaires d'employés,
d'affectations et de dotations.

**Règles**

- Un seul département peut porter le statut « service informatique » (défini
  côté backend).
- Un département utilisé par des données métier ne peut pas être supprimé
  (protection d'intégrité) ; l'interface propose la modification, pas la
  suppression.

---

### UC-02 — Gérer les employés

**Qui** : administrateur IT.
**Où** : *Organisation → Employés*.

**Créer un compte**

1. Cliquer sur **Nouvel employé**.
2. Renseigner **Prénom**, **Nom**, **Email professionnel**, **Téléphone**
   (facultatif).
3. Choisir le **Rôle** : Administrateur IT, Gestionnaire de stock ou Employé.
4. Choisir le **Département**.
5. Saisir le **Mot de passe initial**.
6. Cliquer sur **Créer le compte**.

**Modifier un compte**

1. Icône crayon sur la ligne.
2. Modifier les informations. Le champ
   **Nouveau mot de passe (optionnel)** permet de changer le mot de passe ;
   le laisser vide pour le conserver.
3. **Enregistrer**.

**Réinitialiser un mot de passe**

1. Icône clé sur la ligne.
2. Saisir **Nouveau mot de passe** puis **Confirmation**.
3. Valider : communiquer ensuite le mot de passe à l'employé.

**Activer / désactiver un compte**

La colonne **Statut** et l'action de la ligne permettent de basculer un compte
en inactif. Un compte désactivé ne peut plus se connecter, même avec un jeton
encore valide.

**Règles**

- L'email est unique et sert d'identifiant de connexion.
- Un **Administrateur IT** doit appartenir au service informatique (contrôlé
  par le serveur).

---

### UC-03 — Créer un type d'équipement et ses compatibilités

**Qui** : administrateur IT ou gestionnaire de stock.
**Où** : *Catalogue → Types d'équipements*.

**Créer le modèle**

1. Cliquer sur **Nouveau type**.
2. Renseigner :
   - **Désignation** (ex. « Imprimante laser monochrome »)
   - **Catégorie** (PC, Écran, Switch, Imprimante, Onduleur, Autre)
   - **Marque**
   - **Référence constructeur** (unique, ex. `HP-M404DN`)
   - **Unité de compteur** (Aucun, Pages, Heures)
   - **Seuil d'alerte** (stock minimal avant alerte)
3. Cliquer sur **Créer le type**.

**Définir les consommables compatibles**

1. Sur la ligne du modèle, cliquer sur le bouton **Compatibilités de …**
   (icône réglages).
2. Cocher les types de consommables compatibles.
3. Cliquer sur **Enregistrer la matrice**.

**Résultat** : le modèle est disponible dans les approvisionnements. La
compatibilité conditionne l'installation d'un consommable sur ce modèle.

**Règles**

- Le stock affiché n'est pas modifiable ici : il évolue uniquement via les
  approvisionnements et les mouvements.
- Une référence constructeur ne peut pas être dupliquée.
- Le seuil d'alerte alimente le tableau de bord.

---

### UC-04 — Créer un type de consommable

**Qui** : administrateur IT ou gestionnaire de stock.
**Où** : *Catalogue → Types de consommables*.

1. Cliquer sur **Nouveau type**.
2. Renseigner :
   - **Désignation** (ex. « Toner HP 59A »)
   - **Catégorie** (Toner, Papier, Cartouche, Câble, Batterie, Autre)
   - **Référence** (unique, ex. `CF259A`)
   - **Unité de mesure** (Unité, Ramette, Boîte, Mètre)
   - **Unité d'usage** (Aucun, Pages, Heures, Cycles) : sert au calcul des
     consommations et au champ « usage déclaré » des retours.
   - **Rendement théorique** (facultatif, ex. 3 000 pages)
   - **Traçable unitairement** : activé pour un toner/cartouche, désactivé pour
     du papier en vrac.
   - **Seuil d'alerte**
3. Cliquer sur **Créer le type**.

**Différence clé**

| Traçable unitairement | Conséquence |
| --- | --- |
| ✅ | Une fiche physique par pièce (code-barres/lot). Dotation = sélection des unités ; retour = une pièce précise. |
| ❌ | Suivi du stock global uniquement. Dotation = une quantité ; retour = une quantité. |

---

### UC-05 — Gérer une fiche équipement

**Qui** : administrateur IT ou gestionnaire de stock.
**Où** : *Catalogue → Équipements*.

**Créer manuellement** (déconseillé : préférer un approvisionnement)

1. **Nouvel équipement**.
2. Choisir le **Modèle** : le **Code inventaire** est généré automatiquement
   au format `INV-ANNÉE-SUFFIXE-MODÈLE-NNNN` (par exemple
   `INV-2026-M404DN-0001`). Il reste modifiable si besoin.
3. Renseigner le **Numéro de série**, la **Date d'acquisition**, le
   **Compteur actuel** et, si l'appareil est déjà remis, le
   **Département détenteur**.
4. Cliquer sur **Créer l'équipement**.

La **Supervision SNMP** ne se configure plus dans le formulaire de la fiche :
elle se renseigne depuis la rubrique **Installations** (voir UC-09 bis). La
fiche reste en lecture seule sur l'adresse IP et l'état de la supervision.

**Consulter** : icône œil → fiche avec modèle, marque, référence, série,
acquisition, statut, département, compteur, adresse IP et état de la
supervision SNMP.

**Modifier** : icône crayon.

**Changer le statut**

1. Icône de workflow sur la ligne.
2. Choisir le **Nouveau statut** dans la liste des transitions autorisées.
3. Renseigner une **Observation** (motif).
4. Valider.

**Transitions autorisées**

| Statut actuel | Statuts possibles |
| --- | --- |
| En stock | Affecté, En panne, Réformé |
| Affecté | En stock, En panne, Réformé |
| En panne | En stock, Affecté, Réformé |
| Réformé | — (statut final) |

**Règles**

- Le code inventaire et le numéro de série sont uniques.
- Un équipement ne peut être affecté que s'il est **En stock**.
- Le stock du modèle est ajusté automatiquement lors des changements de statut.

---

### UC-06 — Enregistrer un approvisionnement

**Qui** : administrateur IT ou gestionnaire de stock (service IT).
**Où** : *Mouvements → Approvisionnements*.

1. Cliquer sur **Nouvel approvisionnement**.
2. Choisir l'onglet **Équipements** ou **Consommables**.
3. Sélectionner le **Modèle d'équipement** ou le **Type de consommable**.
4. Choisir le **Type de mouvement** : **Stockage initial** (première entrée) ou
   **Restockage** (réapprovisionnement).
5. Saisir la **Quantité ajoutée** (1 à 100).
6. Ajouter une **Observation** (bon de livraison, fournisseur, commande…).
7. Compléter les lignes générées :

| Cas | Champs par ligne |
| --- | --- |
| Équipement | Code inventaire (proposé automatiquement, obligatoire), Numéro de série, Date d'acquisition, Compteur initial |
| Consommable traçable | Code-barres / lot (facultatif) |
| Consommable non traçable | Aucune ligne : le stock global est augmenté |

Le **Code inventaire** est pré-rempli au format
`INV-ANNÉE-SUFFIXE-MODÈLE-NNNN` dès qu'un modèle est choisi, en suivant la
date d'acquisition de la première ligne. Il se régénère quand le modèle, la
date ou la quantité change ; un code saisi à la main n'est jamais écrasé.

8. Cliquer sur **Enregistrer l'entrée**.

**Résultat**

- Équipement : une fiche physique par unité est créée, au statut **En stock**.
- Consommable traçable : une fiche par pièce est créée, au statut **En stock**.
- Consommable non traçable : seul le stock du type augmente.
- L'entrée apparaît dans l'historique et le stock du catalogue est mis à jour.

**Erreurs fréquentes**

- *« Le nombre d'équipements fournis doit être égal à la quantité ajoutée »* :
  vérifier qu'il y a autant de lignes que la quantité.
- *« Le nombre d'unités fournies doit être égal à la quantité ajoutée »* : même
  contrôle pour un consommable traçable.
- Code inventaire ou code-barres déjà utilisé.

---

### UC-07 — Affecter des équipements à un département

**Qui** : administrateur IT ou gestionnaire de stock.
**Où** : *Mouvements → Affectations*.

1. Cliquer sur **Nouvelle affectation**.
2. Le **Département émetteur** est fixé au **service informatique** : il n'est
   pas modifiable (seul l'IT émet les bons).
3. Choisir le **Département destinataire** (différent de l'émetteur).
4. Choisir l'**Employé transmetteur**.
5. Renseigner si besoin le **Transporteur** (texte libre : coursier, service
   interne, prestataire…). Ce nom n'est pas lié à un employé en base.
6. Renseigner une **Observation** (contexte, référence de commande…).
7. Dans **Équipements en stock**, rechercher puis cocher un ou plusieurs
   appareils.
8. Cliquer sur **Créer le bon**.

**Résultat**

- Les équipements passent au statut **Affecté** et sont rattachés au
  département destinataire.
- Le stock des modèles est décrémenté.
- Un bon d'affectation est créé (consultable via l'icône œil).

**Générer le bon PDF**

- Icône téléchargement sur la ligne, ou bouton **Générer le bon PDF** dans la
  fiche du bon.
- La génération est **asynchrone** : un toast confirme la prise en charge. Le
  fichier est produit par le worker Celery (Redis requis).

> **À savoir** : dans l'interface, le gestionnaire de stock ne peut choisir que
> lui-même comme transmetteur (la liste complète des employés est réservée à
> l'administrateur IT). Les données de démonstration utilisent les référents
> RH/DG, créés via l'API.

**Règles**

- Département émetteur = service informatique (RG-01).
- Département destinataire ≠ département émetteur.
- Seuls les équipements **En stock** peuvent être affectés.

---

### UC-08 — Doter un département en consommables

**Qui** : administrateur IT ou gestionnaire de stock.
**Où** : *Mouvements → Dotations*.

1. Cliquer sur **Nouvelle dotation**.
2. Le **Département émetteur** est fixé au **service informatique** : il n'est
   pas modifiable.
3. Choisir le **Département destinataire** et l'**Employé transmetteur**.
4. Renseigner si besoin le **Transporteur** (texte libre).
5. Renseigner une **Observation**.
6. Pour chaque type de consommable, ajouter une ligne :
   - choisir le **Type de consommable** ;
   - saisir la **Quantité** ;
   - si le type est **traçable**, cocher exactement autant d'unités **En stock**
     que la quantité ;
   - si le type est **non traçable**, aucune unité à cocher.
7. Utiliser le bouton d'ajout pour cumuler plusieurs lignes.
8. Cliquer sur **Créer le bon**.

**Résultat**

- Les unités traçables passent au statut **Doté**.
- Le stock des consommables non traçables diminue.
- Un bon de dotation est créé ; le PDF peut être généré comme pour une
  affectation.

**Erreurs fréquentes**

- *Stock insuffisant* : la quantité demandée dépasse le stock du type.
- *Le nombre d'unités fournies doit être égal à la quantité dotée*.
- Un même type ne peut apparaître qu'une fois par dotation.

---

### UC-09 — Installer un consommable sur un équipement

**Qui** : administrateur IT, gestionnaire de stock, ou employé pour les
consommables et équipements de son propre département.
**Où** : *Suivi d'exploitation → Installations*.

1. Cliquer sur **Installer un consommable**.
2. Choisir le **Consommable doté** : une pièce **Dotée**.
3. Choisir l'**Équipement cible** : un appareil **Affecté**.
4. Saisir le **Compteur de l'équipement au moment de la pose**.
5. Cliquer sur **Enregistrer l'installation**.

**Résultat** : l'installation devient **Active**, le consommable passe au
statut **Installé**. L'onglet **Actives** permet de filtrer les installations en
cours.

**Conditions vérifiées par le serveur**

- Le consommable est au statut **Doté**.
- L'équipement est au statut **Affecté**.
- Le consommable et l'équipement appartiennent au **même département**.
- Un employé ne peut installer que pour **son département** (l'administrateur IT
  et le gestionnaire de stock IT agissent sur tout le parc).
- Le type de consommable est **compatible** avec le modèle d'équipement
  (matrice de compatibilités).
- Le compteur de pose est supérieur ou égal au compteur actuel (RG-03).

---

### UC-09 bis — Installer un équipement (supervision SNMP)

**Qui** : administrateur IT, gestionnaire de stock, ou employé pour les
équipements de son propre département.
**Où** : *Suivi d'exploitation → Installations*.

1. Cliquer sur **Installer un équipement**.
2. Choisir l'**Imprimante à installer** : seules les imprimantes **Affectées**
   visibles par l'utilisateur sont proposées (tout le parc pour
   l'administrateur IT et le gestionnaire de stock IT, son département pour un
   employé).
3. Cocher **Activer la lecture automatique du compteur**.
4. Renseigner l'**Adresse IP** statique (obligatoire si la supervision est
   active, unique dans le parc) et le **Port SNMP** (161 par défaut).
5. Choisir la **Version SNMP** : `v2c` par défaut, ou `v1` pour les
   imprimantes anciennes qui n'exposent que SNMPv1. Renseigner si besoin la
   **Communauté SNMP** (laisser vide pour conserver la communauté existante).
6. Laisser l'**OID du compteur** vide pour l'OID standard Printer MIB
   (`1.3.6.1.2.1.43.10.2.1.4.1.1`).
7. Cliquer sur **Enregistrer l'installation**.

**Résultat** : l'adresse IP et la configuration SNMP sont enregistrées sur
l'équipement. Il devient disponible dans le panneau **Lecture SNMP** des
relevés (UC-11).

**Règles**

- Un employé ne peut installer que les équipements de **son département** ; le
  serveur revérifie ce cloisonnement.
- L'adresse IP est **unique** dans le parc.
- Le numéro de série lu est vérifié à chaque lecture SNMP.
- Désactiver la supervision conserve l'adresse IP et la communauté existantes.

---

### UC-10 — Retirer un consommable

**Qui** : administrateur IT ou gestionnaire de stock.
**Où** : *Suivi d'exploitation → Installations*.

1. Sur l'installation **Active**, cliquer sur l'icône de retrait (clé).
2. Saisir le **Compteur de l'équipement au retrait** (≥ compteur de pose).
3. Cliquer sur **Confirmer le retrait**.

**Résultat** : l'installation est clôturée (date et compteur de fin
renseignés) et le consommable passe au statut **Consommé**.

---

### UC-11 — Enregistrer un relevé de compteur

**Qui** : administrateur IT, gestionnaire de stock, ou employé pour les
équipements affectés à son propre département.
**Où** : *Suivi d'exploitation → Relevés compteurs*.

1. Cliquer sur **Nouveau relevé**.
2. Sélectionner l'**Équipement**.
3. Renseigner la **Début de période** et la **Fin de période**.
4. Saisir le **Compteur début** et le **Compteur fin**.
5. **Lecture SNMP (imprimantes supervisées)** : le panneau **Lecture SNMP**
   s'affiche sous l'équipement.
   - Cliquer sur **Lire le compteur** : le compteur de fin est pré-rempli avec
     la valeur lue sur l'imprimante et le relevé sera marqué comme issu d'une
     **Lecture SNMP**.
   - Si l'imprimante ne répond pas (timeout, IP réattribuée, numéro de série
     incohérent), un message d'erreur est affiché et la saisie manuelle reste
     possible : c'est le mode de repli.
6. Cliquer sur **Enregistrer**.

**Résultat** : le relevé apparaît avec sa **consommation** (fin − début), sa
**Source** (`Saisie manuelle` ou `Lecture SNMP`) et le compteur actuel de
l'équipement est mis à jour.

**Règles**

- Date de fin ≥ date de début.
- Compteur fin ≥ compteur début.
- Compteur début ≥ dernier compteur validé / dernier relevé (RG-03).
- Une lecture SNMP n'est acceptée que si le numéro de série lu correspond à
  celui de la fiche équipement ; sinon la lecture est journalisée en échec.

**Relevé automatique planifié**

Les imprimantes dont la supervision SNMP est activée sont interrogées chaque
nuit à 02:00 par la tâche Celery `tracking.lire_compteurs_snmp` (worker et
beat Celery démarrés). Chaque lecture est journalisée avec la source
« Planifié ».

Sans Redis/Celery, lancer le relevé à la demande depuis `backend` :

```bash
python manage.py lire_compteurs_snmp
python manage.py lire_compteurs_snmp --equipement 42
```

L'option `--equipement` prend l'identifiant technique de l'équipement.

---

### UC-12 — Déclarer un retour de consommable

**Qui** : tout employé actif (gestionnaire de stock, employé, administrateur).
**Où** : *Suivi d'exploitation → Retours & diagnostic*.

1. Cliquer sur **Déclarer un retour**.
2. Choisir le **Type de consommable**.
3. Selon la traçabilité :
   - **Traçable** : choisir la **Pièce physique** concernée (la quantité est
     fixée à 1) ;
   - **Non traçable** : saisir la **Quantité retournée**.
4. Saisir le **Motif du retour** (obligatoire).
5. Si le type possède une unité d'usage (pages, heures, cycles), renseigner
   l'**Usage déclaré**.
6. Cliquer sur **Déclarer le retour**.

**Résultat** : le dossier apparaît dans l'onglet **En attente** avec le statut
« En attente ». Le service IT doit ensuite le diagnostiquer.

**Règles**

- Pour une pièce traçable, elle doit avoir été **dotée au département du
  déclarant** (statut Doté ou Installé).
- Un seul dossier de retour par pièce physique.
- La quantité d'une pièce traçable est toujours 1.
- L'onglet **Traités** liste les dossiers clôturés ; **Tous** affiche les deux.

---

### UC-13 — Diagnostiquer et clôturer un retour

**Qui** : administrateur IT ou gestionnaire de stock.
**Où** : *Suivi d'exploitation → Retours & diagnostic → onglet En attente*.

1. Cliquer sur l'icône stéthoscope (**Diagnostiquer**) de la ligne.
2. La modale rappelle le **motif déclaré** et l'**usage déclaré**.
3. Choisir le **Verdict technique** :
   - **Défaut du consommable**
   - **Anomalie du département**
   - **Usure normale**
   - **Erreur de dotation**
   - ou laisser « Aucun verdict » pour un calcul automatique (pièce
     installée avec compteur exploitable).
4. Renseigner le **Compteur constaté à la réception** si applicable.
5. Saisir un **Commentaire IT**.
6. Cliquer sur **Clôturer le dossier**.

**Résultat**

- Le dossier passe dans **Traités** avec le verdict et l'usage vérifié.
- Le consommable change de statut selon le verdict : **Retourné**, **En stock**
  (erreur de dotation) ou reste **Consommé** s'il l'était déjà.
- Si une installation était active, elle est clôturée avec le compteur fourni
  ou, à défaut, le compteur actuel de l'équipement.

**Calcul automatique** (quand aucun verdict n'est choisi)

| Situation (évaluée dans cet ordre) | Verdict proposé |
| --- | --- |
| Pièce encore **Dotée** (jamais installée) et usage vérifié = 0 | Erreur de dotation |
| Usage vérifié ≥ 1,5 × l'usage déclaré (et ≥ 50 % du rendement si défini) | Anomalie du département |
| Usage vérifié ≥ 90 % du rendement théorique | Usure normale |
| Usage vérifié ≤ 1,2 × l'usage déclaré | Défaut du consommable |
| Sinon | Usure normale |

---

### UC-14 — Consulter le tableau de bord

**Où** : *Général → Tableau de bord* (page d'accueil après connexion).

| Bloc | Contenu |
| --- | --- |
| Indicateurs | Équipements, consommables traçables, installations actives, retours à traiter. |
| Activité récente | Derniers approvisionnements, affectations, dotations et retours du périmètre. |
| Alertes de stock | Références dont le stock est inférieur ou égal au seuil (comptes du service informatique uniquement). |
| Actions rapides | Raccourcis autorisés au rôle (approvisionnement, affectation, dotation, installation, relevé, retour). |
| Mon périmètre | Synthèse des équipements et consommables du département (employés). |

Cliquer sur **Tout voir** ou sur une alerte pour ouvrir l'écran correspondant.

---

### UC-14 bis — Consulter ses notifications

**Qui** : tout compte employé actif.
**Où** : cloche **Notifications** dans la barre supérieure.

1. La cloche affiche un badge avec le nombre de notifications non lues.
2. L'ouvrir pour voir les derniers mouvements reçus par le département :
   - **Équipement affecté** : un bon d'affectation a été enregistré pour le
     département (bon AFF, équipements concernés, date) ;
   - **Consommable doté** : un bon de dotation a été enregistré pour le
     département (bon DOT, types et quantités, date).
3. Cliquer sur une notification ouvre l'écran **Affectations** ou **Dotations**
   correspondant et la marque comme lue.
4. **Tout lire** marque toutes les notifications comme lues.

**À savoir**

- Tous les employés du département destinataire voient la notification, pas
  seulement l'employé transmetteur.
- Les comptes du service informatique retrouvent en plus les **alertes de
  seuil de stock** dans la même cloche.
- L'état lu/non lu est conservé dans le navigateur pour chaque compte. La liste
  est rafraîchie automatiquement toutes les minutes.

---

### UC-15 — Modifier son profil / son mot de passe

**Où** : *Général → Mon profil*.

1. La page affiche nom, email, rôle, département, téléphone et date de création.
2. Pour changer le mot de passe, renseigner **Ancien mot de passe**,
   **Nouveau mot de passe** et la confirmation.
3. Cliquer sur **Mettre à jour le mot de passe**.

Un toast confirme l'activation du nouveau mot de passe.

---

## 4. Parcours complet de bout en bout

Scénario recommandé pour une démonstration, avec les données fournies.

### Étape A — Préparer le référentiel (Admin IT)

1. Se connecter avec `admin@example.com` / `Admin123!`.
2. *Organisation → Départements* : vérifier IT, DG, RH.
3. *Organisation → Employés* : vérifier Karim (gestionnaire de stock, IT),
   Sara (employé, RH), Yacine (employé, DG).
4. *Catalogue → Types d'équipements* : ouvrir **Compatibilités** du modèle
   `HP-M404DN` et vérifier que `CF259A` est coché.

### Étape B — Entrer du stock (Karim)

1. Se connecter avec `karim.bensalem@example.com` / `Stock123!`.
2. *Mouvements → Approvisionnements → Nouvel approvisionnement*.
3. Onglet **Équipements**, modèle `HP-M404DN`, **Restockage**, quantité `1`,
   code inventaire `INV-2026-0004`, numéro de série `SN-2026-0004`, date du
   jour, compteur `0`.
4. **Enregistrer l'entrée** : l'équipement est **En stock**.

### Étape C — Affecter l'équipement (Karim)

1. *Mouvements → Affectations → Nouvelle affectation*.
2. Émetteur IT, destinataire RH, transmetteur (vous-même), observation
   « Poste RH ».
3. Cocher `INV-2026-0004`, puis **Créer le bon**.
4. Ouvrir la fiche du bon et cliquer sur **Générer le bon PDF**.

### Étape D — Doter un toner (Karim)

1. *Mouvements → Dotations → Nouvelle dotation*.
2. Destinataire RH, transmetteur (vous-même).
3. Ligne `CF259A`, quantité `1`, cocher une pièce **En stock**
   (ex. `TON-2026-0004`).
4. **Créer le bon** : la pièce passe **Doté**.

### Étape E — Installer le toner (Karim)

1. *Suivi d'exploitation → Installations → Installer un consommable*.
2. Consommable `TON-2026-0004`, équipement `INV-2026-0004`, compteur `0`.
3. **Enregistrer l'installation** : statut **Installé**, installation
   **Active**.

### Étape F — Relever le compteur (Karim)

1. *Suivi d'exploitation → Relevés compteurs → Nouveau relevé*.
2. Équipement `INV-2026-0004`, période du mois en cours, compteur début `0`,
   compteur fin `450`.
3. **Enregistrer** : consommation de 450 pages.

### Étape G — Déclarer un retour (Sara)

1. Se déconnecter, se connecter avec `sara.haddad@example.com` /
   `Employe123!`.
2. *Suivi d'exploitation → Retours & diagnostic → Déclarer un retour*.
3. Type `CF259A`, pièce concernée, motif « Impression tachée », usage `450`.
4. **Déclarer le retour** : dossier **En attente**.
5. Constater que les menus **Organisation**, **Catalogue** et
   **Approvisionnements** ne sont pas accessibles. Les écrans Affectations,
   Dotations et Installations ne présentent que les éléments du département RH.

### Étape H — Diagnostiquer (Karim)

1. Se reconnecter avec Karim.
2. *Suivi d'exploitation → Retours & diagnostic → En attente*.
3. **Diagnostiquer** le dossier, verdict **Défaut du consommable**, compteur
   constaté `450`, commentaire.
4. **Clôturer le dossier** : le dossier passe dans **Traités**, le consommable
   devient **Retourné**.

### Étape I — Vérifier la cohérence

1. *Catalogue → Équipements* : `INV-2026-0004` est **Affecté** au RH.
2. *Catalogue → Consommables* : la pièce est **Retourné**.
3. *Tableau de bord* : les compteurs et l'activité récente reflètent les
   opérations.

---

## 5. Règles métier et transitions

### Règles structurantes

| Règle | Contenu |
| --- | --- |
| RG-01 | Le département émetteur d'un mouvement de stock est toujours le service informatique. |
| RG-02 | La cohérence des stocks et des statuts est garantie par les services backend (transactions + verrous). |
| RG-03 | Les compteurs sont croissants : pas de retour en arrière entre pose, relevés et retrait. |
| RG-04 | Les mouvements et documents de suivi sont des pièces d'audit : pas de suppression physique. |

### Transitions — équipement

```
EN_STOCK → AFFECTE | EN_PANNE | REFORME
AFFECTE  → EN_STOCK | EN_PANNE | REFORME
EN_PANNE → EN_STOCK | AFFECTE | REFORME
REFORME  → (final)
```

### Transitions — consommable traçable

```
EN_STOCK → DOTE | INSTALLE
DOTE     → INSTALLE | RETOURNE | EN_STOCK
INSTALLE → RETOURNE | CONSOMME
RETOURNE → CONSOMME | EN_STOCK
CONSOMME → (final)
```

### Chaîne fonctionnelle type

```
Approvisionnement → Affectation (équipement) ┐
                                             ├→ Installation → Relevé → Retrait
Dotation (consommable) ──────────────────────┘
                                   └→ Retour → Diagnostic IT
```

---

## 6. Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Les listes du catalogue mettent ~8 s | Redis non démarré (cache) | Démarrer Redis, ou patienter : le backend bascule sur la base. |
| Toast « Génération du bon lancée » mais aucun PDF | Worker Celery/Redis absent | Démarrer Redis et un worker Celery. |
| Page « Accès restreint » | Rôle/département insuffisant | Utiliser un compte autorisé (voir matrice des rôles). |
| `401 Unauthorized` | Session expirée ou compte désactivé | Se reconnecter ; vérifier le statut du compte. |
| `409 transition_statut_invalide` | Ordre des statuts non respecté | Vérifier le statut actuel (doté avant installation, affecté avant pose…). |
| `400 Stock insuffisant` | Quantité supérieure au stock | Réapprovisionner ou réduire la quantité. |
| « Le compteur de début ne peut pas être inférieur… » | Compteur incohérent (RG-03) | Saisir un compteur ≥ dernier compteur validé. |
| « Lecture SNMP impossible — Aucune réponse… » | Imprimante hors tension, IP erronée, port fermé, communauté incorrecte ou version SNMP désactivée sur l'appareil | Vérifier l'IP statique, le port 161 et la communauté. Si l'appareil n'a que SNMPv1 activé (page de configuration « Règles SNMP »), choisir la version **v1** dans **Installer un équipement**. Saisir le compteur manuellement en attendant. |
| « IP incohérente : l'imprimante interrogée déclare… » | Adresse IP réattribuée à un autre appareil | Corriger l'adresse IP de la fiche équipement ; la lecture a été journalisée en échec. |
| Bouton **Lire le compteur** désactivé | Supervision SNMP non activée ou adresse IP absente | Utiliser **Installations → Installer un équipement** pour renseigner l'adresse IP et activer la supervision. |
| « Le consommable et l'équipement doivent appartenir au même département » | Dotation et équipement dans des départements différents | Doter le consommable au département détenteur de l'équipement. |
| « Vous ne pouvez retourner qu'un consommable doté à votre département » | Pièce d'un autre département | Déclarer le retour depuis un compte du département concerné. |
| Aucun équipement dans la modale d'affectation | Aucun appareil **En stock** | Approvisionner ou récupérer un équipement. |
| Aucun consommable dans la modale d'installation | Aucune pièce **Dotée** pour ce département | Créer une dotation d'abord. |

---

*Document maintenu avec le frontend `HardwareManagement-client`. Voir aussi
[`DONNEES_DEMO.md`](./DONNEES_DEMO.md) pour le détail des comptes et des données
de démonstration.*

Utilisateur	Email	Mot de passe	Rôle	Département
IT Admin	admin@example.com	Admin123!	Administrateur IT	Service IT (IT)
Karim Bensalem	karim.bensalem@example.com	Stock123!	Gestionnaire de stock	Service IT (IT)
Sara Haddad	sara.haddad@example.com	Employe123!	Employé	Ressources Humaines (RH)
Yacine Merabet	yacine.merabet@example.com	Employe123!	Employé	Direction Générale (DG)