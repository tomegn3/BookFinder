# Bookfinder

Retrouvez chaque livre (et DVD, disque, jeu) chez vous en un clic : pièce, meuble, étagère, place.

## Les pages
- **`index.html`** : page d'accueil et démonstration. Les tarifs sont masqués (`TARIFS=false`, ici et dans `app.html`) tant que le paiement n'existe pas.
- **`app.html`** : l'appli (collection, ajout, meubles, wishlist, profil).
- **`recherche.html`** : recherche d'un livre avec suggestions, fiche et rangement.
- **`scan.js`** : lecture du code-barres d'un livre (caméra ou photo), sur l'appareil, sans bibliothèque extérieure.
- **`qr.js`** : dessine les étiquettes QR des meubles (lien `app.html#meuble-…`), sans bibliothèque extérieure.
- **`sw.js`**, `manifest.webmanifest`, `icone-*.png` : appli installable et consultable hors connexion (Internet d'abord, copie locale seulement sans réseau).
- **`pilotage.html`** : espace de pilotage du projet (à ne pas y mettre d'informations confidentielles : le dépôt est public).

## Comment ça marche
Le site est statique : pas de serveur, pas de compilation. Les données restent **dans le navigateur** (clé `bf3`), donc propres à chaque appareil. La synchronisation (Profil, facultative, `synchro.js`) les copie aussi dans Firebase (Firestore) pour les comptes créés par le propriétaire ; la clé `apiKey` qui s'y trouve est publique, l'accès est protégé par les règles Firestore et le mot de passe. Le menu Profil permet d'exporter et d'importer une sauvegarde.

En ajoutant seulement un titre, l'appli complète la fiche : **auteur, éditeur, genre, couverture et résumé court**, à partir de Google Books et d'Open Library. Le test de connexion est dans Profil › Catalogue de livres.

## Publier
1. Réglages › Pages › *Deploy from a branch* › `main` / racine.
2. Déposer les fichiers (Add file › Upload files).
3. Augmenter le numéro dans `version.json` **et le même dans `sw.js`** (ligne `const V`) : les visiteurs reçoivent la nouvelle version sans vider le cache.

Domaine personnalisé : créer un fichier `CNAME` contenant uniquement le nom de domaine, une fois le DNS configuré (un mauvais `CNAME` casse le site).

## Tester sans toucher à vos données
Importer `data/exemple-bibliotheque.json` depuis Profil › Importer, dans un autre navigateur ou un autre profil : l'import **remplace** les données du navigateur.

## Droits et limites
- Les couvertures viennent d'Open Library et Google Books et appartiennent aux éditeurs : vérifier l'usage commercial.
- Les mentions légales sont celles d'un site personnel non professionnel : si le service devient payant, l'identité de l'éditeur doit y figurer. Textes non relus par un juriste.
- Google/Apple, le paiement, les amis et la messagerie demandent un serveur : voir `todo.md`.

## Documentation
[`docs/api.md`](docs/api.md) · [`docs/architecture.md`](docs/architecture.md) · [`todo.md`](todo.md) · [`CLAUDE.md`](CLAUDE.md)
