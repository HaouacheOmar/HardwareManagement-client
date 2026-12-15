# Données de démonstration — Parc IT

Jeu de données appliqué à la base de développement SQLite
(`HardwareManagement/backend/db.sqlite3`) le **02/12/2026**, pour la recette du
frontend.

- Application : `http://127.0.0.1:5173`
- API : `http://127.0.0.1:8000/api/v1`
- Les identifiants techniques (id) peuvent différer si le jeu est rejoué ; les
  **codes métier** (emails, codes département, références, codes inventaire,
  codes-barres) sont stables et servent de référence.

---

## 1. Comptes utilisateurs

| Utilisateur       | Email                          | Mot de passe   | Rôle                  | Département            |
| ----------------- | ------------------------------ | -------------- | --------------------- | ---------------------- |
| IT Admin          | `admin@example.com`            | `Admin123!`    | Administrateur IT     | Service IT (`IT`)      |
| Karim Bensalem    | `karim.bensalem@example.com`   | `Stock123!`    | Gestionnaire de stock | Service IT (`IT`)      |
| Sara Haddad       | `sara.haddad@example.com`      | `Employe123!`  | Employé               | Ressources Humaines (`RH`) |
| Yacine Merabet    | `yacine.merabet@example.com`   | `Employe123!`  | Employé               | Direction Générale (`DG`)  |

> Les mots de passe sont hachés en base. `admin@example.com` est un
> administrateur **applicatif** (`ADMIN_IT`), pas un superutilisateur Django :
> l'accès se fait par l'interface React, pas par `/admin`.

### Ce que chaque compte permet de démontrer

| Compte            | Organisation | Catalogue (écriture) | Mouvements de stock | Suivi & diagnostic | Déclarer un retour |
| ----------------- | :----------: | :------------------: | :-----------------: | :----------------: | :----------------: |
| `admin@example.com` | ✅ | ✅ | ❌ (lecture seule) | ✅ (lecture) | ✅ |
| `karim.bensalem@…`  | ❌ | ✅ | ✅ | ✅ | ✅ |
| `sara.haddad@…`     | ❌ | ❌ | ❌ | Lecture de son périmètre | ✅ |
| `yacine.merabet@…`  | ❌ | ❌ | ❌ | Lecture de son périmètre | ✅ |

> Particularité volontaire du backend : la création des approvisionnements,
> affectations et dotations est réservée au **gestionnaire de stock du service
> IT**. L'administrateur IT gère l'organisation et le catalogue, mais ne crée
> pas de mouvement de stock.

---

## 2. Départements

| Code | Nom                  | Service IT |
| ---- | -------------------- | :--------: |
| `IT` | Service IT           | ✅ (unique) |
| `DG` | Direction Générale   | ❌ |
| `RH` | Ressources Humaines  | ❌ |

---

## 3. Catalogue

### 3.1 Types d'équipement (3)

| Référence       | Désignation                        | Catégorie  | Marque | Unité compteur | Seuil d'alerte | Stock |
| --------------- | ---------------------------------- | ---------- | ------ | -------------- | -------------- | ----: |
| `HP-M404DN`     | LaserJet Pro M404dn                | Imprimante | HP     | Pages          | 2              | 3     |
| `HP-M403DN`     | LaserJet Pro M404dn †              | Imprimante | HP     | Pages          | 2              | 0     |
| `HP-PB450-G10`  | Ordinateur portable ProBook 450    | PC         | HP     | Heures         | 1              | 0     |

† Libellé historique du jeu de données d'origine (référence `HP-M403DN`) ; le
stock est à 0, ce qui déclenche une alerte.

### 3.2 Types de consommables (2)

| Référence    | Désignation       | Catégorie | Unité mesure | Unité d'usage | Rendement | Traçable | Seuil | Stock |
| ------------ | ----------------- | --------- | ------------ | ------------- | --------: | :------: | ----: | ----: |
| `CF259A`     | Toner HP 59A      | Toner     | Unité        | Pages         | 3 000     | ✅       | 5     | 7     |
| `PAP-A4-80`  | Ramette A4 80g    | Papier    | Ramette      | Aucun         | —         | ❌       | 5     | 15    |

- **Traçable** : chaque pièce physique possède sa fiche (code-barres/lot) et
  suit le cycle `EN_STOCK → DOTE → INSTALLE → RETOURNE → CONSOMME`.
- **Non traçable** : seul le stock global du type est suivi (pas de fiche
  unitaire).

### 3.3 Compatibilités (obligatoires pour installer)

| Équipement    | Consommable compatible |
| ------------- | ---------------------- |
| `HP-M404DN`   | `CF259A`               |
| `HP-M403DN`   | `CF259A`               |

---

## 4. Équipements physiques (5)

| Code inventaire   | Modèle          | N° série       | Acquisition | Statut    | Département | Compteur |
| ----------------- | --------------- | -------------- | ----------- | --------- | ----------- | -------: |
| `INV-001`         | `HP-M404DN`     | `SN-001`       | 01/03/2026  | En stock  | —           | —        |
| `INV-2026-0001`   | `HP-M404DN`     | `SN-2026-0001` | 15/01/2026  | Affecté   | RH          | 1 250    |
| `INV-2026-0002`   | `HP-M404DN`     | `SN-2026-0002` | 15/01/2026  | En stock  | —           | 0        |
| `INV-2026-0003`   | `HP-M404DN`     | `SN-2026-0003` | 15/01/2026  | En stock  | —           | 0        |
| `INV-2026-0010`   | `HP-PB450-G10`  | `SN-2026-0010` | 02/02/2026  | Affecté   | DG          | 0        |

---

## 5. Consommables physiques (10)

| Code-barres / lot | Type     | Statut     | Emplacement / dossier                              |
| ----------------- | -------- | ---------- | -------------------------------------------------- |
| `TON-2026-0001`   | `CF259A` | Installé   | Monté sur `INV-2026-0001` (RH), compteur début 0     |
| `TON-2026-0002`   | `CF259A` | Retourné   | Retour traité — verdict « Défaut du consommable »   |
| `TON-2026-0003`   | `CF259A` | Doté       | Doté au RH — retour en attente de diagnostic        |
| `TON-2026-0004`   | `CF259A` | En stock   | Magasin IT                                          |
| `TON-2026-0005`   | `CF259A` | En stock   | Magasin IT                                          |
| `TON-2026-0006`   | `CF259A` | En stock   | Magasin IT                                          |
| `TON-2026-0007`   | `CF259A` | En stock   | Magasin IT                                          |
| `TON-2026-0008`   | `CF259A` | En stock   | Magasin IT                                          |
| `TON-2026-0009`   | `CF259A` | En stock   | Magasin IT                                          |
| `TON-2026-0010`   | `CF259A` | En stock   | Magasin IT                                          |

---

## 6. Mouvements enregistrés

### 6.1 Approvisionnements (4)

| # | Date       | Type             | Cible             | Quantité | Détail créé                                   | Opérateur |
| - | ---------- | ---------------- | ----------------- | -------: | --------------------------------------------- | --------- |
| 4 | 02/12/2026 | Stockage initial | `HP-M404DN`       | 3        | `INV-2026-0001` → `INV-2026-0003`             | Karim     |
| 5 | 02/12/2026 | Stockage initial | `HP-PB450-G10`    | 1        | `INV-2026-0010`                               | Karim     |
| 6 | 02/12/2026 | Stockage initial | `CF259A`          | 10       | `TON-2026-0001` → `TON-2026-0010`             | Karim     |
| 7 | 02/12/2026 | Stockage initial | `PAP-A4-80`       | 20       | Stock vrac (aucune fiche unitaire)            | Karim     |

Observations enregistrées :

- « Dotation initiale imprimantes — fournisseur HP »
- « Poste nomade direction »
- « Lot initial toners — commande CMD-2026-014 »
- « Stock papeterie trimestre 1 »

### 6.2 Affectations (2)

| Bon | Date       | Émetteur | Destinataire | Équipement      | Transmetteur    | Opérateur | Observation                        |
| --- | ---------- | -------- | ------------ | --------------- | --------------- | --------- | ---------------------------------- |
| 3   | 02/12/2026 | IT       | RH           | `INV-2026-0001` | Sara Haddad     | Karim     | Imprimante du bureau RH            |
| 4   | 02/12/2026 | IT       | DG           | `INV-2026-0010` | Yacine Merabet  | Karim     | Poste nomade direction générale    |

### 6.3 Dotations (2)

| Bon | Date       | Émetteur | Destinataire | Lignes                                                              | Unités attribuées              | Transmetteur |
| --- | ---------- | -------- | ------------ | ------------------------------------------------------------------- | ------------------------------ | ------------ |
| 2   | 02/12/2026 | IT       | RH           | `CF259A` × 2 + `PAP-A4-80` × 5                                       | `TON-2026-0001`, `TON-2026-0002` | Sara Haddad  |
| 3   | 02/12/2026 | IT       | RH           | `CF259A` × 1                                                         | `TON-2026-0003`                | Sara Haddad  |

### 6.4 Installation (1)

| # | Consommable     | Équipement      | Compteur début | Compteur fin | État    |
| - | --------------- | --------------- | -------------: | -----------: | ------- |
| 2 | `TON-2026-0001` | `INV-2026-0001` | 0              | —            | Active  |

### 6.5 Relevé de compteur (1)

| # | Équipement      | Période                  | Compteur début | Compteur fin | Consommation |
| - | --------------- | ------------------------ | -------------: | -----------: | -----------: |
| 3 | `INV-2026-0001` | 01/11/2026 → 30/11/2026  | 0              | 1 250        | 1 250 pages  |

Le compteur actuel de `INV-2026-0001` est passé à **1 250**.

### 6.6 Retours de consommables (3)

| # | Consommable       | Département | Quantité | Motif                                        | Usage déclaré | Usage vérifié | Verdict                  | État       |
| - | ----------------- | ----------- | -------: | -------------------------------------------- | ------------: | ------------: | ------------------------ | ---------- |
| 2 | `TON-2026-0002`   | RH          | 1        | Toner livré endommagé, jamais utilisé        | 0             | 0             | Défaut du consommable    | Traité     |
| 3 | `TON-2026-0003`   | RH          | 1        | Impression tachée après 300 pages            | 300           | —             | —                        | En attente |
| 4 | Ramette A4 80g    | RH          | 2        | Ramettes endommagées par l'humidité          | —             | —             | —                        | En attente |

Commentaire IT du retour #2 : « Cartouche percée à la livraison. Pièce
réformée, remplacement effectué. »

---

## 7. Tableau de bord attendu (compte IT)

| Indicateur             | Valeur |
| ---------------------- | -----: |
| Équipements            | 5      |
| Consommables traçables | 10     |
| Installations actives  | 1      |
| Retours à traiter      | 2      |

**Alertes de stock** (stock ≤ seuil) :

| Référence       | Stock | Seuil |
| --------------- | ----: | ----: |
| `HP-M403DN`     | 0     | 2     |
| `HP-PB450-G10`  | 0     | 1     |

> Une unité affectée n'est plus comptée dans le stock du modèle. C'est pourquoi
> `HP-PB450-G10` apparaît en alerte alors que `INV-2026-0010` existe et est
> affecté à la DG.

---

## 8. Parcours de visite conseillé (5 minutes)

1. **Karim** (`karim.bensalem@example.com` / `Stock123!`)
   - Tableau de bord : 5 équipements, 10 consommables, 1 installation,
     2 retours en attente, 2 alertes.
   - Mouvements → voir les 4 entrées, 2 affectations, 2 dotations.
   - Suivi → 1 installation active, 1 relevé de 1 250 pages, 2 retours en
     attente.
2. **Sara** (`sara.haddad@example.com` / `Employe123!`)
   - Tableau de bord limité à son périmètre RH.
   - Suivi → Retours & diagnostic : 3 dossiers RH, dont 2 en attente.
   - Déclarer un retour (toner ou ramettes).
3. **Karim** de nouveau → Diagnostiquer un retour en attente et clôturer le
   dossier.
4. **Admin** (`admin@example.com` / `Admin123!`)
   - Organisation → Départements et Employés.
   - Catalogue → Types d'équipements (matrice de compatibilités), Types de
     consommables, Équipements, Consommables.

---

## 9. Notes techniques

- Toutes les dates de mouvement sont celles du jour du seed (02/12/2026) ;
  elles proviennent de `auto_now_add`.
- La base est SQLite en développement. Le cache Redis n'est pas démarré : les
  listes du catalogue peuvent mettre ~8 s à répondre la première fois.
- Les bons PDF d'affectation et de dotation sont générés à la demande lors du
  téléchargement (réponse binaire directe). WeasyPrint est utilisé s'il est
  disponible ; sur Windows, le rendu bascule automatiquement sur Edge/Chrome
  headless, sans worker Celery ni Redis.
- Les numéros de bon (`#2`, `#3`, `#4`) et d'installation reflètent l'historique
  de la base ; ils peuvent être différents après une réinitialisation.
