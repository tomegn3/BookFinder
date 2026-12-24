# Architecture

## Stockage : `localStorage['bf3']`
```json
{
  "lang": "fr", "theme": "blanc", "plan": "free", "bio": "", "favs": [],
  "user": {"email": "…", "name": "…"},
  "fu": [{"id": 1, "name": "Ma bibliothèque", "room": "Salon", "memo": ""}],
  "sh": [{"id": 2, "f": 1, "lv": 1, "cap": 30}],
  "it": [{"id": 10, "kind": "book", "title": "", "author": "", "publisher": "", "collection": "",
          "genre": "", "isbn": "", "cover": "", "summary": "", "rating": 0, "status": "in",
          "shelf": 2, "slot": 1, "who": "", "since": ""}],
  "ev": [{"id": 11, "item": 10, "k": "add", "who": "", "pl": "", "d": "2026-12-13T10:00:00.000Z"}],
  "wi": [{"id": 12, "title": "", "author": "", "kind": "book", "cover": "", "isbn": ""}]
}
```
- `cor` (facultatif) : corbeille de cet appareil, jamais synchronisée. Une entrée `{id, d, i, e, f, p}` = date de suppression, objet, historique, favori, place écrite ; effacée après 30 jours.
- `kind` : `book`. `dvd`, `music` et `game` ne se créent plus depuis le chantier 29, mais restent lus, affichés, synchronisés et exportés : ne pas les retirer du code. `status` : `in`, `reading`, `lent`, `given`, `sold`.
- `shelf` pointe vers `sh[].id`, `slot` = position depuis la gauche (1 = la plus à gauche).
- `bf3acc` : comptes locaux (empreinte SHA-256, **pas** de sécurité réelle). `bf3reco` : cache des suggestions.

## Organisation d'`app.html`
1. Base : écrans, données, meubles, collection.
2. Extension v4 : en-tête, profil, tarifs, thèmes.
3. Traducteur (`TD`, `PT`, `trS`) : le texte est écrit en français puis traduit à l'affichage.
4. Dialogues, catalogue, 3D, langue, démarrage rapide, suggestions.
5. Couche catalogue (`gb`, `lookup`, `enrichItem`, `diagApi`) : Google Books + Open Library.
6. Routage et démarrage (`go`).

Chaque couche **redéfinit** des fonctions de la précédente : en ajouter une nouvelle doit se faire avant la section « Routage et démarrage ».

`cherche(texte)` est la recherche unique (accueil et collection) ; `flot(zone, liste, rendu)` affiche une liste par lots.

Styles complets (`STY` : edito, mini, premium, contemp) : `S.theme` porte leur nom, `<html>` reçoit `data-t` (couleurs) et `data-sty` (formes et disposition). Les anciens thèmes n'ont pas `data-sty`. `S.photo` et `S.fond` sont des images réduites, propres à l'appareil sauf si « Même profil partout » est activé (voir plus bas).

Bibliothèque immersive (chantier 40) : style par défaut. `S.look` absent ou `'imm'` = immersive, `'classique'` = style ou couleur de `S.theme`. `S.amb` = `auto` (sombre de l'appareil, ou de 19 h à 7 h), `soir` ou `jour`. `thm()` rend `immsoir` ou `immjour` dans `data-t`, avec `data-sty`. Choisir un style classique écrit `S.look='classique'` ; `S.theme` n'est jamais modifié par l'immersive. Ces deux champs restent sur l'appareil.


## Pages et données partagées
`index.html` écrit `user`, `plan`, `lang` ; `recherche.html` ajoute des livres ; `app.html` lit et écrit tout. Toujours relire `bf3` avant d'écrire.

## Site de présentation (chantier 17)
- `index.html` (accueil), `tarifs.html`, `aide.html` partagent `site.css` et `site.js` (textes, langue, styles, en-tête et pied de page).
- Les liens portent un numéro (`site.css?v=17`) : l'augmenter dans les trois pages dès que `site.css` ou `site.js` change.
- `offres.json` : seul endroit où changer les prix et le contenu des offres. Aucun paiement n'est branché. Le champ `places` est un texte affiché : la limite réelle de l'application est dans `storage.js`.
- Le style essayé sur le site est gardé le temps de la visite (`sessionStorage`, `bf-site-style`), jamais dans la bibliothèque. Seule la langue y est écrite.

## Grandes bibliothèques (chantier 18)
- La bibliothèque reste dans `localStorage['bf3']`, même JSON. Les caractères hors latin-1 sont écrits `\uXXXX` (`BF.court`) : Safari compte deux octets par caractère dès qu'il y en a un seul.
- Copies de sécurité de plus de 400 000 caractères : IndexedDB `bookfinder`, magasin `copies` (`BF.grand`). Clés `avant-import`, `avant-synchro`, `commun-…` (dernier état synchronisé, désigné par `bi` dans `bf3_synchro`). Repères dans `localStorage` : `bf3_avant_import_grand`, `bf3_avant_synchro_grand`. En dessous, tout reste comme avant.
- Synchronisation : jusqu'à 1 Mo, un seul document (format 1, inchangé). Au-delà, format 2 : le document devient un sommaire et les fiches vont dans `photos/lot-{empreinte}`, sous les mêmes règles d'accès. Sommaire, nouveaux lots et suppressions partent dans une seule écriture.
- Une version antérieure à la 18 refuse le format 2 avec un message et n'écrit rien.

## Liste partagée par lien (chantier 19)
- `partage.js` (`BP.lien`, `BP.lit`) : objets → `liste.html#l=…`, et retour. Contenu : JSON `[1, mot, [[titre, auteur, type, isbn, couverture], …]]` en base64 pour adresses. 30 titres et 8 000 caractères au maximum.
- La partie après `#` n'est pas envoyée au serveur. Rien n'est enregistré ailleurs.
- Ne jamais ajouter au lien : place, prêts, note, résumé, photo, nom.
- Les couvertures sont limitées aux catalogues de la liste `CO`, à l'envoi comme à la lecture. Un lien reçu est une donnée inconnue : tout est revérifié et échappé.
- `liste.html` n'écrit dans `bf3` que si l'on touche « Ajouter à ma wishlist ».

## Écran « Ajouter » (version 2026-12-19-20)
Une couche de `app.html` (« Ajout simplifié ») réorganise le formulaire construit par `vAdd` : elle déplace les champs, elle n'en retire aucun.
- Les champs facultatifs sont dans `<details id="plus">`. Les identifiants `f_*` restent dans la page : `autofill`, `codeLu` et `sgPick` s'en servent.
- `#fm` (message) doit rester juste avant le bouton d'enregistrement.
- La dernière étagère choisie (`derS`) reste en mémoire vive, jamais dans `bf3`.
- L'écran « Modifier » n'est pas replié.

## Amis sur invitation (chantier 21)
- `amis.js` (`BA`) dialogue avec Firestore par la connexion de `synchro.js` (`BFS.api`). L'écran est la couche « Amis sur invitation » de `app.html` (`vAmi`).
- Collections : `partages/{uid}` (pseudo `p`, liste `d`, adulte `a`), `prives/{uid}` (numéros des livres choisis), `invitations/{code}`, `liens/{uidA_uidB}`, `blocages/{qui_qui}`, `signalements/{qui_qui}`.
- Les accès sont décidés par les règles Firebase. Les mettre en place **avant** de publier cette version ; sinon l'écran affiche « Les amis ne sont pas encore activés ».
- Une invitation sert une fois : l'amitié est créée et l'invitation supprimée dans la même écriture, sinon les règles refusent.
- La liste réutilise le format de `partage.js` (`BP.rang`, `BP.lis`), 200 livres au maximum. Ne jamais y ajouter : place, prêts, note, résumé, photo, e-mail.
- Après une synchronisation réussie, `BFS.apres` met la liste à jour si un livre choisi a changé. Le choix est relu sur le compte avant d'écrire. Repère local : `bf3_amis`, effacé à la déconnexion.
- Les signalements se lisent seulement dans la console Firebase.

## Messages et prêts entre amis (chantier 30)
- `messages.js` (`BM`) utilise les outils de `amis.js` (`BA.outils`). L'écran est la couche « Messages et prêts entre amis » de `app.html` (`diVa`).
- `discussions/{uidA_uidB}` {`u`, `de`, `t`} = dernier mouvement ; `…/messages/{m}` {`de`, `k` (`m` texte, `l` livre), `x` ≤ 500, `l`, `t`} ; `…/prets/{p}` {`de` = emprunteur, `e`, `l`, `r` = retour, `t`, `q`}.
- États d'un prêt : `demande` → `oui` ou `non` (le prêteur), `annule` (l'emprunteur) ; `oui` → `rendu` (le prêteur). Les règles refusent tout autre passage.
- Les heures sont posées par le serveur (`REQUEST_TIME`). Un message porte un numéro tiré d'avance : un nouvel essai ne crée pas de doublon.
- `prives/{uid}.v` retient jusqu'où chaque conversation a été lue. Toute écriture dans `prives` utilise un `updateMask`.
- Tant que les règles du chantier 30 ne sont pas en place, `DI.ok` vaut `false` : les boutons sont cachés et les amis marchent comme avant.
- Coût : écran ouvert, une lecture toutes les 15 secondes ; sinon au plus un contrôle toutes les 2 minutes. Aucune notification quand l'appli est fermée.
- Accepter un prêt note le livre prêté dans la bibliothèque du prêteur ; chez l'emprunteur, rien n'est ajouté à ses livres.

## Même profil partout (chantier 23)
- `profil.js` (`BR`), facultatif et désactivé au départ, à activer sur chaque appareil. Suit : `S.theme`, `S.bio`, `S.photo`, `S.fond`. Jamais : langue, pseudo, forfait, clé Google.
- Sur le compte : `biblio/{uid}/photos/profil` (style, texte, empreintes des images), `photos/profil-photo` et `photos/profil-fond` (images, relues seulement si l'empreinte change). Mêmes règles Firebase que la bibliothèque : rien à changer.
- Comparaison à trois par champ avec le repère local `bf3_profil`, effacé à la déconnexion. Même champ changé des deux côtés : question, rien n'est écrasé.
- Passage après une synchronisation réussie (`BFS.apres`), au plus une fois par minute si rien n'a changé ici.
- Un style inconnu de la version installée est ignoré et n'est jamais écrasé sur le compte.

## Librairies proches (chantier 24)
- `proches.js` (`BL`) : position, appels, nettoyage, distances ; aucun affichage. L'écran est la couche « Librairies proches » de `app.html` : `prOuvre(titre)`, `prFerme()`, fenêtre `#prdg`.
- Rien n'est enregistré : la position reste en mémoire vive et disparaît à la fermeture ou au changement d'écran.
- Les textes de `#prdg` sont traduits sur place ; `trRun` l'ignore pour ne pas traduire un nom de librairie.
- L'ancien `near` (position exacte envoyée à Google Maps) est supprimé.

## Nouveautés des auteurs (chantier 25)
- `nouveautes.js` (`NV`) : auteurs, recherche, tri ; aucun affichage. L'écran est la couche « Nouveautés de vos auteurs » de `app.html`, bloc `#nouv` au-dessus de `#reco`, traduit sur place et ignoré par `trRun`.
- Mémoire locale `bf3nouv` (par auteur, 14 jours), jamais synchronisée ni exportée ; peut être effacée sans perte.
- Préparé 4 s après l'ouverture de l'appli (`nvPret`), page visible seulement ; « Découvrir » s'affiche alors sans attente.
- Quitter l'écran arrête la recherche ; ce qui est déjà trouvé est gardé.

## Fiche d'un livre pas encore à soi, carte (chantier 26)
- `bkV(b)` (app.html) : fenêtre ouverte depuis les nouveautés, les suggestions et la wishlist. Résumé cherché à l'ouverture, rien n'est enregistré dans `bf3`.
- `carte.js` (`CT.pose`) : carte sans bibliothèque, dans la fenêtre des librairies ; la position de la personne est dessinée sur l'appareil, jamais envoyée.
- `bf3nouv` passe en `v:2` : l'ancienne mémoire des nouveautés est recalculée.
- Chantier 28 : chaque livre de `bf3nouv` peut porter `iv` (image Inventaire, vide si absente), `id` (date), `cover` et `cd` (autre source, date). Champs facultatifs : `v` ne change pas.

## État de lecture et questions (chantier 31)
- Champs facultatifs d'un livre : `lu` (`non` à lire, `cours` commencé, `oui` lu ; vide ou absent : pas indiqué) et `luD` (AAAA-MM-JJ, seulement quand un livre commencé est terminé). Toute autre valeur est ignorée (`luDe`). Ne jamais deviner un état ni une date.
- À ne pas confondre avec `status: reading`, qui dit que le livre est **sorti** de l'étagère. Le sortir pour lire le marque aussi `cours` ; au retour, l'appli propose « Je l'ai fini ».
- Les anciennes versions gardent ces champs sans les afficher, y compris par la synchronisation. Ils ne partent ni chez les amis ni dans un lien partagé.
- `questions.js` (`BQ.lis`) reconnaît des mots en quatre langues, sur l'appareil, sans réseau. Un titre ou un auteur écrit tel quel passe toujours avant une question.
- Une question nouvelle : l'ajouter dans `T` (ordre important) et dans `quRep` (`app.html`).

## Carnet et état du livre (chantier 32)
- `n_<numéro>` sur un livre : `{k:'n' impression | 'c' citation, x: texte (2 000 caractères au plus), p: page, d: date}`. Un champ par texte, 200 au plus par livre : deux appareils qui écrivent en même temps gardent les deux. Supprimer = retirer le champ. Une valeur mal formée est ignorée, jamais effacée.
- `et` : `neuf`, `bon`, `abime` ou vide. `an` (annoté), `de` (dédicacé), `tr` (trésor), `ra` (à racheter) : 1 ou vide.
- Les anciennes versions conservent ces champs sans les afficher. Ils ne partent ni chez les amis, ni dans un lien partagé ; ils suivent la synchronisation, la sauvegarde et la corbeille.
- Recherche par citation : `caCher` (phrase exacte, sinon au moins 3 mots dont 7 sur 10). Écran `car`, « Mon carnet ».

## Envies, livre oublié, défis et bilan (chantier 33)
- Tout est calculé sur l'appareil, sans réseau. Écrans `def` (défis), `bil` (bilan), `dat` (dates à indiquer) ; le reste est en haut de « Découvrir ».
- `luD` peut maintenant être saisie par la personne (`fuDate`), jamais dans le futur. Un livre « Lu » sans date n'est compté dans aucune année.
- `S.defi` : `{an, mo, au, ge, ci}` = but choisi (entier). Propre à l'appareil, non synchronisé ; gardé dans la sauvegarde. Toute autre valeur est ignorée (`deA`).
- Envies (`HU`) : mots reconnus dans le genre, sinon au moins deux mots différents dans le titre, la collection et le résumé.
- Livre oublié (`fuOubli`) : rangé, ni lu ni commencé, depuis le plus longtemps sans mouvement ni note ; au moins 5 livres possibles. Le même toute la journée.

## Outils pratiques (chantier 34)
- Écran `out` (Collection › Outils pratiques), et `pdf`, `inv`, `dem`, `imx`. Liens aussi dans Rangements et Profil › Sauvegarde.
- `pdf.js` : `BPDF.fait(blocs, pied)` fabrique un PDF A4 sur l'appareil (polices Helvetica intégrées aux lecteurs, codage WinAnsi). Les lettres hors alphabet latin deviennent « ? ». Rien n'est envoyé ; le mot pour les proches n'est pas enregistré.
- Inventaire : propre à l'appareil, clé `localStorage` `bf3_inv` (`{<id étagère>:{d,ok,ko}, cur:{s,m}}`), hors `bf3`. Il ne change aucun livre, sauf « À racheter » (`ra`).
- Déménagement : un carton est un meuble `ct:1` (pièce « Cartons », une étagère). Les anciennes versions le voient comme un meuble ordinaire ; le champ est gardé par la synchronisation. Déplacements notés dans l'historique (`move`).
- Import d'une autre appli : CSV (virgule, point-virgule ou tabulation, 5 Mo et 20 000 lignes au plus), colonnes reconnues par leurs titres et modifiables. Doublons ignorés (ISBN, sinon titre + auteur). Les livres vont dans un nouveau meuble « Livres importés » ; l'import passe par `BF.replace`, donc « Annuler le dernier import » fonctionne. Limite du forfait respectée.

## Icônes de la barre du bas (chantier 36)
- `IC.home` (livre), `IC.rg` (carton) et `IC.pf` (silhouette) sont redéfinis juste avant la couche du chantier 16 (`renT`). Dessins Tabler Icons (licence MIT, (c) Paweł Kuna), trait de l'appli (`.ic`, 1,8). `IC.pf` sert aussi dans Profil (`icS('pf')`). Découvrir, Ajouter et les autres icônes ne changent pas.

## Page de pilotage (chantier 37)
- `pilotage.html` est retirée du site public : stratégie, prix envisagés et décisions ne sont plus en ligne. Une copie privée est gardée hors du dépôt. Aucune page ni aucun script du site n'y renvoyait ; ses réglages étaient seulement dans le navigateur (`bfroad`, `bfcost`, etc.).

## Page tarifs (chantier 38)
- Textes des offres dans `offres.json` seulement. L'offre gratuite liste ce qui existe déjà : nouveautés de vos auteurs, amis et messages (avec la synchronisation), et l'absence de limite de livres avec la synchronisation (`BF.quota` : compte relié = `MAX.prem`). « Amis, messages » n'est plus annoncé comme « bientôt » dans Premium.

## Protection des données (chantier 39)
- `storage.js` : `BF.protege(S)` appelle `navigator.storage.persisted()`, puis `persist()` seulement s'il y a au moins un livre. Lancé par `BF.remind(S)` à l'ouverture. `BF.status(S)` ajoute la ligne `#bfProt` dans la carte Sauvegarde du Profil (active / non accordée / indisponible), en 4 langues. Ne lit ni n'écrit aucune donnée.

## Chantier 41 : accueil en forme de meuble
En style immersif, `homeRes` remplace le mur de couvertures (`#mur`) par `#imeu` : le meuble choisi (`S.immFu`, sinon celui qui a le plus de livres, hors cartons) dessiné étagère par étagère, une tranche par livre (`.isp`, couleur et taille tirées du titre, rien de stocké). Pendant une recherche, le meuble du premier livre rangé trouvé s'affiche au-dessus des résultats : les livres trouvés de ce meuble sont allumés (`.on`), les autres éteints (`.off`), et un encadré donne la place. Le petit plan `drawFu` n'est plus ajouté aux résultats dans ce cas. Styles classiques : rien ne change.

## Chantier 42 : retouches du meuble
Ambiance Jour en blanc (fond, cartes, intérieur du meuble presque blanc) ; encadrés blancs en Soir. Tranches : `imTx` choisit la taille (11, 10 ou 9 px) puis 2 ou 3 lignes en élargissant la tranche ; au-delà, titre raccourci avec « … » (le titre complet reste dans le nom lu et la fiche). Choix du meuble : boutons `.imfb` (aria-pressed) au lieu du menu déroulant.
Ambiance Jour toute blanche et épurée (règles `html[data-sty][data-t=immjour]`) : en-tête, barre du bas et meuble blancs, étagères en simple trait gris, boutons noirs, tranches à plat. Pendant une recherche, seules les étagères qui contiennent un livre trouvé sont montrées.

## Chantier 43 : une seule apparence
`imm()` vaut toujours vrai et `ambS()` toujours faux : `thm()` donne toujours `immjour`. La carte Apparence (#appa) est retirée de Profil. Les anciennes valeurs `S.look`, `S.amb`, `S.theme` restent dans les données mais ne servent plus. Le code des anciens styles reste dans app.html, inutilisé. Site : section #styles et lien « Styles » retirés ; aide et FAQ disent qu'il n'y a qu'une apparence.

## Chantier 51 : retrouver plus vite
- `ev(item,k,who,pl)` note aussi l'étagère (`s`) et la place (`n`) quand un emplacement est donné. Les anciens événements, sans `s`/`n`, restent lus par leur texte `pl`.
- Fiche : « Emplacements » (`plHist`) regroupe les événements add/move/back. « Ici depuis le » n'apparaît que si le dernier groupe correspond à la place actuelle ; sinon la date est dite inconnue, jamais devinée. « Avant » liste les places précédentes avec leurs dates.
- Introuvable : champ `pe` (date) sur un livre rangé, avec un badge `.b3pe`. Tout déplacement l'efface et note `{k:'edit',x:'re'}`. « Je l'ai retrouvé » le remet à sa place ou ailleurs. Filtre « Introuvable » dans Ma collection.
- Plusieurs livres : liste `#sel_l` et barre `#selbar` (Tout cocher, Terminer, Déplacer, Changer le genre ou l'auteur avec Annuler, Introuvables). Seul un livre rangé est déplacé.

## Chantier 52 : statistiques et bilan
- Écran `sta` (Ma collection › Mes statistiques), calculé à chaque ouverture, rien d'enregistré. Livres possédés = `luA`. Lus par mois sur 12 mois (`luD`). Auteurs et genres (`biTop`). Évolution d'après le premier événement `add` de chaque livre. Où sont les livres.
- Chaque bloc indique combien de livres n'ont pas l'information (lecture, date de fin, auteur, genre, date d'ajout). Ils sont exclus, jamais devinés.
- Mon année (`bil`) : « Voir mon année en histoire » ouvre `#anst`, des écrans à faire défiler (toucher à droite ou à gauche, flèches, Échap). `anDessin` dessine sur l'appareil une image PNG 1080 × 1920, avec seulement des nombres, des titres et des noms d'auteurs. Partage par `navigator.share({files})` quand c'est possible, sinon « Enregistrer l'image ».
- `EX.bil` est réaffecté, car la table `EX` gardait l'ancienne fonction.

## Chantier 53 : collections, lieux, cartons
- **Collections :**
  - Une définition est un événement `{item:0,k:'col',who:nom}` dans `S.ev`. Elle est donc synchronisée, gardée par la fusion (`item` absent des livres) et conservée par les anciennes versions.
  - Un livre appartient à une collection par un champ `c_<id>=1`, fusionné champ par champ.
  - Une collection ne touche jamais `shelf`, `slot` ni `status`. Un livre peut être dans plusieurs collections sans être copié.
  - Écrans `cls` (grille) et `cl1` (détail). Section « Collections » dans la fiche. Bouton « Collection » dans la barre de sélection. Supprimer et retirer proposent Annuler.
- **Lieux :**
  - Une définition est un événement `{item:0,k:'mai',who:nom}`. Un meuble ou un carton porte `mai=<id>` ; sans ce champ, il est au domicile principal.
  - `placeOf` commence par le nom du lieu quand ce n'est pas le domicile principal, grâce à `maiPre`, une fonction sans dépendance, donc sûre avant le chargement du bloc.
  - Rangements : puces de filtre (`maiF`), « Gérer les lieux », « Changer de lieu », et choix du lieu à la création d'un meuble.
  - Supprimer un lieu ramène ses meubles au domicile principal. Aucun livre ne bouge.
- **Cartons :**
  - L'étiquette QR d'un carton (`#meuble-<id>`) ouvre l'écran `ctv` : son contenu dans l'ordre, avec une recherche au-delà de 8 livres, Déballer et Étiquette. Le QR d'un meuble ordinaire ouvre toujours Rangements.
  - L'étiquette imprimée d'un carton liste ses 12 premiers titres.
  - Le scanner intégré lit seulement les codes EAN-13 : un QR se vise avec l'appareil photo du téléphone.
- `EX.dem` est réaffecté pour la même raison que `EX.bil`.

## Chantier 55 : vitrine
- `vitrine.js` (`BFV`) et la page `vitrine.html#v=<code>`. Une vitrine montre toute la bibliothèque (`s='a'`), un meuble (`'f<id>'`) ou une collection (`'c<id>'`).
- Firestore : `vitrines/{code}` = {`de` compte, `t` titre ≤ 60, `s`, `d` = `[1, lignes]` ≤ 900 000 caractères}. Le code a 22 caractères tirés au hasard : c'est le seul moyen d'y arriver.
- Une ligne = celle de `partage.js` (`BP.rang`) + le genre en 6ᵉ position. Au plus 5 000 livres, les premiers par ordre alphabétique. Ne jamais y ajouter : place, étagère, lectures, notes, prêts, photos, e-mail.
- Lecture sans compte et sans clé (`fetch` direct, `allow get: if true`). Le propriétaire liste ses vitrines par `de == uid`, 10 au plus.
- Après chaque synchronisation réussie (`BFS.apres`), `BFV.suit` réécrit seulement les vitrines dont le contenu a changé. Une requête par session pour connaître ses vitrines ; après une erreur, pause de 10 minutes.
- « Supprimer mon compte » efface aussi les vitrines (`synchro.js` appelle `BFV.efface`).
- Carte « Vitrines » dans Profil, après le foyer. Règles : `regles-firestore-chantier55.txt` (à coller **avant** de publier, sinon la carte affiche « pas encore activées »).

## Chantier 56 : amis par meuble ou collection, coups de cœur
- Ce que voient les amis se choisit par meubles et collections (et toujours livres un par un) : `prives/{uid}.s` = `{v:1, s:['a'|'f<id>'|'c<id>'], m:[numéros]}`. `prives.d` garde la liste complète des numéros montrés, pour les anciennes versions.
- `partages/{uid}.d` : jusqu'à 5 000 livres et 900 000 caractères, par ordre alphabétique. `BA.calc(sel)` (dans `app.html`) calcule numéros et lignes ; `BA.suit` s'en sert après chaque synchronisation : un livre rangé dans un meuble coché apparaît tout seul.
- Coups de cœur (case décochée au départ) : `coeurs/{uid}` = `{d: [1, lignes]}`, livres notés 4 ou 5, 2 000 au plus. Lisible seulement par un ami **qui a aussi** son document `coeurs` (règle Firebase). Décocher efface le document.
- « Aimé par vos amis » sur la fiche d'un livre : repère local `bf3_coeurs` (pseudos et clés ISBN / titre+auteur), relevé à l'ouverture de l'écran Amis et au plus deux fois par jour après une synchronisation.
- La liste d'un ami : recherche, paquets de 120, filtre « Ses coups de cœur ». « Supprimer mon compte » et « Quitter et tout effacer » effacent aussi `coeurs/{uid}`.
- Règles : `regles-firestore-chantier56.txt` (à coller **avant** de publier).

## Chantier 57 : intelligence sans IA (tout sur l'appareil)
- Goûts : `S.ev` {`item:0`, `k:'gout'`, `who` = genre, `x` = `'+'` aimé ou `'-'` évité}. Ils suivent la synchronisation comme les collections. Carte « Mes goûts de lecture » dans Profil.
- « Que lire maintenant ? » (`quIdee`) : genres évités écartés s'il reste d'autres livres ; points pour un genre aimé (3), un auteur déjà noté 4 ou 5 (2), un coup de cœur d'ami (2), plus une part de hasard que « D'autres idées » renouvelle. La raison s'affiche sous chaque idée.
- Recherche par description : quand on tape des mots, `dsCherche` les cherche dans les résumés et les notes des livres (mots outils retirés, en quatre langues). Section « livres dont le résumé ou vos notes en parlent », avec un extrait. Aucun réseau.
- Mode invité : repère local `bf3_invite` (jamais synchronisé). Recherche seule, barre du bas cachée, fiche en lecture seule (place ou état, jamais le nom de l'emprunteur). Sortie par une petite addition.

## Chantier 59 : Découvrir suit vos goûts
- `recoInto` est remplacé : les suggestions « Selon vos goûts : … » viennent d'abord des genres aimés (2 au plus), sinon du genre le plus présent qui n'est pas évité.
- Les livres du catalogue dont le genre (`genreOf`) ou les catégories correspondent à un genre évité sont écartés, de même que les livres de vos genres évités comme point de départ « Parce que vous avez… ».
- La mémoire des suggestions (`bf3reco`) tient compte des goûts : un changement de goût donne de nouvelles suggestions.

## Chantier 60 : finitions (bilan qualité du 2026-12-22)
- `a60` : `<html lang>` suit `S.lang` ; tout champ sans nom reçoit l'étiquette qui le précède en `aria-label` (repère `data-a60`), le tri de la collection « Trier la collection ». Relancé à chaque changement de l'écran (MutationObserver).
- `PAL` (couvertures de remplacement) un peu plus foncé : contraste du titre blanc ≥ 4,5.
- Puces : zone de toucher agrandie par un `::after` invisible ; `.rcb` et le logo font au moins 44 px de haut.
- Traduction ajoutée : « + Ajouter un autre lieu… ».

## Chantier 61 : premiers pas
- Carte d'accueil `#ob61` en haut de l'Accueil, en 3 étapes : décrire le meuble créé d'office (nom, pièce, étagères, capacité), ajouter un premier livre (scanner ou taper le titre), le retrouver avec la recherche.
- État `S.ob61` (1 meuble fait, 2 livre ajouté, 3 terminé ou passé), propre à l'appareil. Une bibliothèque qui a déjà des livres passe directement à 3 : rien ne change pour les utilisateurs actuels.
- « Passer l'accueil » à chaque étape ; jamais en mode invité. L'étape 3 se valide quand la recherche montre le premier livre.

## Chantier 62 : animation de « Comment ça marche ? »
- Site (index.html) : à côté des 3 étapes, un téléphone où « Le Voleur d'art » se tape lettre par lettre, puis la fiche et son emplacement apparaissent ; la boucle recommence. Retour de l'animation qui existait avant le chantier 17.
- `demo62()` dessine le téléphone, `anim62()` l'anime (relancée à chaque rendu, donc au changement de langue). Avec « réduire les animations », l'état final est affiché sans mouvement.
- Style dans un bloc `<style>` d'index.html (site.css n'est pas modifié). Textes d62_* dans les 4 langues. Sur grand écran : étapes à gauche, téléphone à droite ; sur téléphone : l'un sous l'autre.

## Chantier 63 : site, recherche d'essai sans suggestions
- Page d'accueil du site : les boutons de suggestion « Jane Eyre », « Verne », « Zola » sous la recherche d'essai sont retirés (demande de l'utilisateur). La recherche d'essai et l'étagère d'exemple restent identiques.

## Chantier 64 : site, bas de page sans lien Tarifs
- site.js : le bas de page de toutes les pages du site ne garde que le logo Bookfinder ; le lien « Tarifs » est retiré (demande de l'utilisateur). Tarifs reste accessible par le menu du haut.
- Les 5 pages du site appellent site.js?v=64, pour que les navigateurs prennent la nouvelle version.

## Chantier 65 : mode librairie
- Écran `lib` (« Mode librairie »), ouvert depuis l'Accueil (lien sous la recherche) et depuis Découvrir.
- On scanne un code-barres : verdict immédiat « Vous l'avez déjà » (avec l'emplacement ou le prêt), « Il est dans votre wishlist » ou « Vous ne l'avez pas ». La comparaison se fait par ISBN, puis par titre et auteur une fois le livre trouvé dans le catalogue. Par ISBN, elle marche sans réseau.
- Boutons : « Scanner le suivant », « Ajouter à ma wishlist », « Je l'achète : le ranger » (formulaire d'ajout prérempli ; le livre quitte la wishlist une fois rangé).
- Recherche par titre ou auteur en secours. La liste « Vérifiés pendant cette visite » n'est pas enregistrée.

## Chantier 66 : recherche à la voix
- Bouton 🎤 dans la recherche de l'Accueil (`#v66`, dans `.rq`), seulement si le navigateur offre la reconnaissance vocale. Le texte compris remplace la recherche ; « où est », « where is »… et la ponctuation finale sont retirés (`v66Net`).
- Second appui : arrête l'écoute. Micro refusé : message pour l'autoriser dans les réglages.
- `dict` (micros du formulaire d'ajout) écoute désormais dans la langue de l'appli (`v66L`) au lieu de toujours le français, et affiche un message au lieu d'une alerte si la dictée manque.

## Chantier 67 : site en blanc
- Le site n'a plus qu'un style, Minimaliste, pour tous les visiteurs (`site.js` : `sty` vaut toujours `mini` ; les pages démarrent avec `data-t="mini"`). Avant, il reprenait l'ancien style choisi dans l'appli.
- `site.css` : le bandeau du haut (`--champ`) passe en blanc, séparé par un trait fin. Le bloc de fin, le pied de page et le bouton « Ouvrir l'appli » restent noirs.
- Les 5 pages appellent `site.css?v=67` et `site.js?v=67`.
