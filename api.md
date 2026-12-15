# Catalogue de livres : API utilisées

Les fiches viennent de deux sources gratuites, **interrogées en parallèle** puis fusionnées.

## Google Books
- `GET https://www.googleapis.com/books/v1/volumes?q=…&maxResults=…`
- Requêtes : `intitle:"…"`, `inauthor:"…"`, `subject:"…"`.
- Donne : titre, auteurs, éditeur, catégories, ISBN, couverture, **description**.
- **Sans clé, la limite est vite atteinte (erreur 429).** Avec une clé gratuite (Google Cloud › API Books), la limite est plus large. La clé se saisit dans Profil › Catalogue de livres (stockée dans le navigateur, jamais dans le dépôt).

## Open Library
- `GET https://openlibrary.org/search.json?title=…&author=…&subject=…&fields=…`
- Donne : titre, auteurs, éditeur, sujets, ISBN, `cover_i`, année.
- Résumé : `GET https://openlibrary.org/works/OL…W.json` (champ `description`, quand il existe).
- Couvertures : `https://covers.openlibrary.org/b/id/{cover_i}-L.jpg` ou `…/b/isbn/{isbn}-M.jpg?default=false`.

## Comportement de l'appli
1. Titre saisi → les deux sources sont interrogées ; Google en pause 60 s après un 429.
2. La meilleure fiche est choisie : titre le plus proche, auteur, présence d'une couverture, langue de l'interface.
3. Les champs **vides** sont remplis : auteur, éditeur, genre (converti en français), ISBN, couverture, résumé (≈ 300 caractères, coupé à la phrase). Ce que l'utilisateur a saisi n'est jamais écrasé.
4. Si une source tombe, l'autre prend le relais ; si les deux échouent, un message indique le code de chaque source et un bouton **Réessayer**.
5. Cache mémoire de 10 minutes par requête.

## Diagnostic
Profil › Catalogue de livres › *Tester la connexion* affiche l'état de chaque source (OK, limite atteinte, accès refusé, pas de réponse).

## Limites
Livres rares ou éditions peu courantes : fiche incomplète possible. Résumés dans la langue de l'édition. Droits des couvertures : voir README.
