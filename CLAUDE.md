# Bookfinder : consignes pour l'assistant

## Le projet
Bookfinder aide à retrouver un livre (ou un DVD, un disque, un jeu) chez soi : **pièce › meuble › étagère › place**.
Le site est **statique** (HTML + JavaScript, aucune étape de compilation) et publié par GitHub Pages à la racine du dépôt.

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | Page d'accueil : démonstration, tarifs, connexion, 4 langues |
| `app.html` | L'appli : collection, ajout, meubles, wishlist, profil |
| `recherche.html` | Barre de recherche de livres + fiche à ranger (écrit dans les mêmes données que l'appli) |
| `pilotage.html` | Espace de pilotage : roadmap, problème, marché, coûts et rentabilité |
| `auto-refresh.js` + `version.json` | Recharge la page quand une nouvelle version est publiée |
| `docs/` | Documentation (API, architecture) |
| `data/` | Données d'exemple pour tester l'import |

Ne déplacez pas les pages dans des sous-dossiers : les liens (`app.html`, `index.html#pricing`…) supposent la racine.

## Données
Tout est stocké dans le navigateur, clé `localStorage` **`bf3`** (voir `docs/architecture.md`). Les comptes (`bf3acc`) sont locaux : ce n'est pas une vraie sécurité.
Les pages `index.html`, `app.html` et `recherche.html` partagent ces données : un changement de format doit rester **compatible** avec les données existantes.

## Règles de style
- Interface en **français, anglais, espagnol et allemand**. Tout nouveau texte visible doit être traduit dans les quatre langues (`D` dans `index.html`, `TD` et `PT` dans `app.html`, `D` dans `recherche.html`).
- Fond blanc ou noir, police du système, icônes SVG simples (pas d'emojis comme icônes principales).
- Pas de `alert`, `confirm` ni `prompt` : utiliser les boîtes de dialogue de la page (`askd`, `sured`, `toast`).
- Échapper tout texte venant d'une API avant de l'afficher (`esc`).
- Respecter `prefers-reduced-motion`.

## Catalogue de livres
Google Books **et** Open Library, interrogés en parallèle (voir `docs/api.md`). Google Books sans clé est vite limité (erreur 429) : ne jamais dépendre d'un seul fournisseur et toujours afficher une erreur lisible. Aucune clé ne doit être écrite dans le dépôt : elle se saisit dans Profil › Catalogue de livres.

## Vérifier avant de livrer
1. `node --check` sur le JavaScript de chaque page.
2. Tester avec un faux navigateur (réseau simulé) : Google en 429, Google qui répond, les deux en échec.
3. Vérifier les 4 langues sur les écrans modifiés.
4. Augmenter `version.json` et le numéro de `sw.js` (`const V`) pour forcer le rechargement chez les utilisateurs.

## Ne pas faire
- Ne pas ajouter de clé, de mot de passe ou de donnée personnelle au dépôt.
- Ne pas promettre une fonction qui demande un serveur (Google/Apple, paiement, amis) : elle est dans `todo.md`.
- Les textes légaux sont des **modèles** à faire relire par un juriste.
