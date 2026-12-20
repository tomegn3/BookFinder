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

- Les images passent par deux redirections (2 à 5 s) : `sw.js` les garde dans le cache `couvertures-1` (4 000 au plus, relues après 30 jours, absence retenue 7 jours). Par ISBN, 100 demandes au plus en 5 minutes.

## Secours par ISBN (`FI.secours`, `fiches.js`)
Seulement si la fiche trouvée par ISBN est absente ou incomplète, et sans jamais remplacer un champ rempli.
- **BnF** : `GET https://catalogue.bnf.fr/api/SRU?…&recordSchema=dublincore&query=bib.isbn adj "…"`. Donne titre, auteur, éditeur, année (Licence Ouverte). Couverture, en dernier recours : `https://catalogue.bnf.fr/couverture?appName=NE&idArk=ark:/12148/cb…&couverture=1` (erreur 500 = pas d'image). **Bloque vite** : une demande toutes les 1,5 s, 10 minutes de pause au premier refus.
  La BnF tranche aussi quand un ISBN a servi à deux livres et que l'autre catalogue donne le mauvais.
  Sans ISBN, la BnF est aussi interrogée par titre. Elle propose seulement : rien n'est rempli sans votre « Oui ».
  Format Unimarc : il donne aussi le résumé et dit si une couverture existe. Après un refus, pause de 10 minutes, puis reprise des fiches restées incomplètes.
- **Inventaire** : `GET https://inventaire.io/api/entities?action=by-uris&uris=isbn:…`. Donne la couverture.

## Apple Books (`FI.apple`)
- `GET https://itunes.apple.com/search?media=ebook&entity=ebook&country=fr&term=…`, sans clé. Une demande toutes les 3,2 s, 10 minutes de pause au premier refus.
- Sert seulement à reconnaître le titre et l'auteur. **Images et textes jamais repris** : ils sont réservés à la promotion de sa boutique. Un lien « Voir sur Apple Books » est proposé quand il n'y a pas de résumé.

## Éditions étrangères (`FI.etr`, `FI.fran`)
En français, un ISBN qui ne commence pas par 978-2 ou 979-10 est une édition étrangère : elle est retirée des propositions si une édition française du même livre est connue, sinon signalée.

## Trouver un livre (`FI.ou`)
Simples liens, ouverts au toucher : Les Libraires (ISBN exact), Leboncoin, Vinted. Aucun appel automatique.

## Librairies proches (`proches.js`, `BL`)
- **Photon** (komoot, données OpenStreetMap), sans clé ni compte, sans garantie de service. `GET https://photon.komoot.io/reverse?lat=…&lon=…&radius=…&limit=50&include=osm.shop.books` ; villes : `/api?q=…`.
- Appel seulement au toucher. Position arrondie à 2 décimales avant l'envoi. Le livre cherché n'est jamais transmis. Après un refus pour excès : pause d'une minute.
- 50 lieux au plus ; ni horaires, ni stock. Garder la mention « © OpenStreetMap (ODbL) ».
- Changer de serveur : `BL.regle({lieux, villes})`.

## Nouveautés (`nouveautes.js`, `NV`)
- **BnF**, API SRU, sans clé. Deux demandes pour 8 auteurs : livres parus depuis le 1er janvier de l'an dernier, puis existence du même titre avant cette date (réédition : écartée). Auteur très réédité (plus de 50 réponses) : titres vérifiés un par un.
- Appel à l'ouverture de « Découvrir », 24 auteurs au plus par visite, 8 par demande (chantier 27 : deux demandes groupées au lieu de seize) ; résultats gardés 14 jours. Passe par la file d'attente de la BnF (`FI.bnfL`), sans la retenir plus de 3 s.
- Couvertures (chantier 28), dans l'ordre : **Inventaire**, une seule demande pour tous les livres montrés (`NV.inventaire`, image `/img/entities/300x450/…`) ; **BnF** si elle annonce une image, une à la fois et 1 s entre deux ; **Google Books** par numéro, sans clé (`books/content?vid=ISBN…&zoom=1`, image « absente » reconnue à sa taille 128 × 170 ou 128 × 184) ; BnF sans annonce ; Open Library.
- La BnF coupe l'accès pendant plusieurs minutes après une trentaine de demandes rapprochées (constaté le 20/12/2026). Après 3 images refusées de suite, on s'en passe 5 minutes.
- Écartés : déjà possédés, gros caractères, clubs, coffrets, autres langues, sans ISBN, auteur seulement préfacier ou traducteur.
- Essayés et non retenus : Open Library (sorties rares et autoédition), recherche par genre à la BnF (revues et rééditions), Google Books (limite quotidienne sans clé).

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

### Chantier 26
- Image réduite : ajouter `&largeur=300&hauteur=450` (les **deux**, sinon image de 6 px). Environ 20 Ko au lieu de 300.
- La BnF **coupe toute connexion** (connexion réinitialisée, quelques minutes) quand les demandes sont trop nombreuses, constaté le 20/12/2026. D'où : une image à la fois, 0,7 s entre deux départs, demandes groupées, résultats gardés 14 jours, images gardées 30 jours par `sw.js`.
- Auteur disparu : zone 700/701/702, `$f` « 1802-1885 » (« 1947-.... » pour un vivant). Pas de nouveautés, relu après 6 mois environ.

## Carte (`carte.js`, `CT`)
- Images `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, sans clé, sans garantie. Mention © OpenStreetMap obligatoire, pas de chargement d'avance, pas d'usage intensif. Si elles manquent, la carte disparaît et la liste reste.

## Stock en librairie
Aucun accès ouvert trouvé. L'appli ne l'affiche donc pas : elle ouvre la page du livre sur Les Libraires (`/recherche/?q=ISBN`). Ne jamais afficher un stock supposé.
