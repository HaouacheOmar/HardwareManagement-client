# Parc IT — Frontend

Interface React de gestion du parc informatique : catalogue, stock, mouvements
(approvisionnements, affectations, dotations) et suivi d'exploitation
(installations, relevés de compteurs, retours & diagnostic).

## Stack

- **React 18** + **TypeScript** + **Vite**
- **TanStack Query** pour l'état serveur (cache, invalidation)
- **Axios** pour les appels API (`withCredentials: true`)
- **React Router** pour la navigation
- **Lucide** pour les icônes
- Design system maison (tokens CSS, typographie **DM Sans**, bleu `#074589`)

## Prérequis

- Node.js 20+ et npm
- Le backend `HardwareManagement` démarré sur `http://127.0.0.1:8000`

## Démarrage

```bash
npm install
cp .env.example .env   # facultatif : le proxy Vite suffit en développement
npm run dev
```

L'application est servie sur `http://127.0.0.1:5173`. Les requêtes `/api` sont
proxyfiées vers `http://127.0.0.1:8000` (voir `vite.config.ts`).

## Scripts

| Commande            | Description                                  |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Serveur de développement Vite                |
| `npm run typecheck` | Vérification TypeScript sans émission        |
| `npm run build`     | Build de production dans `dist/`             |
| `npm run preview`   | Prévisualisation du build                    |

## Authentification

Le backend dépose les JWT dans des cookies **HttpOnly** ; aucun jeton n'est
stocké en JavaScript. Le client Axios :

- envoie les cookies (`withCredentials`) ;
- recopie le cookie `csrftoken` dans l'en-tête `X-CSRFToken` pour toute
  requête mutante (POST/PUT/PATCH/DELETE) ;
- tente un `POST /auth/refresh/` transparent sur une réponse `401`, puis
  redirige vers la connexion si le rafraîchissement échoue.

## Organisation du code

```
src/
├── api/            # client Axios, contrats TypeScript, endpoints, clés de requête
├── components/     # UI réutilisable (Button, Modal, DataTable, champs, layout…)
├── config/         # navigation et libellés de menu
├── contexts/       # AuthContext, ToastContext
├── hooks/          # données de référence (départements, types, employés)
├── lib/            # constantes métier, helpers de formatage, debounce
├── pages/          # écrans par domaine (organization, catalog, inventory, tracking)
└── styles/         # tokens, base, composants, layout, pages
```

Les pages suivent un même schéma : liste filtrable + pagination, modales de
création/édition, mutations TanStack Query avec invalidation et retours
utilisateur via des toasts.

## Contrats API

- Enveloppe paginée standard : `{ count, page, page_size, num_pages, next, previous, results }`.
- Les listes du **catalogue** renvoient un tableau brut : `getList()` normalise
  les deux formes côté client.
- Erreurs métier `{ detail, code }` et erreurs de champs DRF sont affichées via
  `getErrorMessage` / `getFieldErrors`.

## Rôles

Les écrans et actions respectent les permissions du backend :

| Rôle                  | Périmètre                                                       |
| --------------------- | --------------------------------------------------------------- |
| `ADMIN_IT` + service IT | Organisation, catalogue, stock                                  |
| `GESTIONNAIRE_STOCK` + service IT | Catalogue, approvisionnements, affectations, dotations, suivi |
| `EMPLOYE`             | Consultation de son périmètre, déclaration des retours          |

## Notes

- La génération des bons PDF est **asynchrone** (Celery + Redis côté backend) :
  l'API répond `202` et le PDF est produit par le worker.
- Les listes du catalogue sont mises en cache Redis côté serveur : sans Redis
  local, chaque requête peut prendre plusieurs secondes avant de revenir.

## Design

Les sources de la charte (police DM Sans) sont conservées dans
`SYSTEM_DESIGN/`. Les couleurs et espacements sont centralisés dans
`src/styles/tokens.css`.

## Documentation

- [`docs/DONNEES_DEMO.md`](docs/DONNEES_DEMO.md) — comptes, catalogue,
  équipements, consommables et mouvements du jeu de démonstration.
- [`docs/GUIDE_UTILISATION.md`](docs/GUIDE_UTILISATION.md) — guide pas à pas
  de chaque cas d'usage, du référentiel au diagnostic des retours.
