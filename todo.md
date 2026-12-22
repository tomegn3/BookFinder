# Bookfinder : tâches

Légende : ✅ fait · 🚩 prêt · 🔄 en cours · 📥 à faire

## 🚩 Prêt (pas publié)
- Chantier 39 : demander au navigateur de protéger les données, et afficher dans Profil si la protection est active

## ✅ Terminé
- Chantier 38 : page tarifs corrigée — amis, messages et nouveautés de vos auteurs dans l'offre gratuite, synchronisation sans limite de livres, « meilleures ventes » précisé
- Chantier 37 : page de pilotage retirée du site public (copie privée gardée hors du site)
- Chantier 36 : icônes de la barre du bas — livre (Bibliothèque), carton (Rangements), silhouette simple (Profil)
- Chantier 34 : outils pratiques — bibliothèque en PDF (liste ou document à transmettre), inventaire d'une étagère, déménagement en cartons, import depuis Goodreads, Babelio, StoryGraph, Libib ou un CSV
- Chantier 33 : envies de lecture, livre oublié, défis, bilan de l'année, date de fin modifiable
- Chantier 32 : carnet de lecture (impressions, citations, recherche par citation), état du livre, annoté, dédicacé, trésor, à racheter
- Chantier 31 : questions toutes prêtes et écrites (« Que n'ai-je pas lu ? »), état de lecture (à lire, commencé, lu), écran « Mes lectures »
- Chantier 30 : messages entre amis, envoi d'un livre, demande de prêt acceptée ou refusée
- Chantier 29 : Bookfinder ne parle plus que de livres (anciens DVD, disques et jeux conservés) ; liens légaux et aide au bas du Profil seulement
- Chantier 28 : couvertures des nouveautés bien plus complètes (Inventaire d'abord, puis BnF, Google Books, Open Library)
- Chantier 27 : nouveautés bien plus rapides (demandes groupées, préparées à l'ouverture)
- Chantier 26 : couvertures plus rapides, auteurs disparus écartés, fiche au toucher, carte des librairies, lien vers le stock
- Chantier 25 : nouveautés des auteurs de la bibliothèque, dans Découvrir (BnF)
- Chantier 24 : librairies et bibliothèques proches, sur accord, position arrondie
- Chantier 23 : même profil sur tous les appareils (style, présentation, photo, image de fond), facultatif
- Chantier 22 : liens du bas en double corrigés sur l'écran Amis
- Chantier 21 : amis sur invitation, cercle privé
- Chantier 20 : écran Ajouter simplifié, détails repliés
- Chantier 19 : partager jusqu'à 30 titres par lien, sans compte
- Chantier 18 : grandes bibliothèques, environ 6 000 livres, synchronisation par lots
- Chantier 17 : site refait (étagère à essayer, quatre styles), page Tarifs lue dans `offres.json`, page Aide et contact
- Concept, première version en ligne (GitHub Pages)
- Appli : meubles, étagères, places, 4 types d'objets, prêts, historique, wishlist, sauvegarde
- Site d'accueil blanc, tarifs avec réductions croissantes (−20 / −30 / −40 %), 4 langues
- Connexion e-mail locale, profil, 5 favoris, code de parrainage, thèmes
- Localisation pièce › meuble › étagère › place, meuble dessiné dans la recherche
- Livres en 3D avec vraie couverture, bibliothèque par défaut au premier lancement
- Wishlist : recherche par auteur, titre similaire ou genre
- Traduction FR / EN / ES / DE des écrans principaux, dialogues uniformes
- Fiche complétée automatiquement (auteur, éditeur, genre, couverture, **résumé court**) avec Google Books + Open Library, diagnostic dans le profil
- `recherche.html` : suggestions en direct et fiche prête à ranger
- Espace de pilotage : coûts, rentabilité, roadmap (retiré du site public au chantier 37, gardé en privé)
- Couvertures gardées sur l'appareil, accueil centré sur la recherche, listes par lots
- Scan du code-barres, scan en série sur une même étagère
- Déplacement de plusieurs objets à la fois
- Menu à 4 onglets avec bouton « + » central, thème sombre automatique
- Appli installable sur l'iPhone, consultable hors connexion
- Étiquettes QR sur les meubles
- Catalogues de secours par ISBN : BnF et Inventaire ; photo de couverture proposée dans la fiche
- « Trouver près de chez moi » : Les Libraires, Leboncoin, Vinted
- Éditions françaises d'abord, Apple Books pour reconnaître l'auteur, fiches douteuses signalées
- Couverture posée toute seule, lien vers le résumé sur Les Libraires
- Résumés de la BnF, « Mauvais résumé ? », « Changer la couverture », reprise après une pause de la BnF
- Livres sans ISBN : recherche par titre à la BnF, « Aucun n'est le bon » et « Chercher autrement »
- Suggestions : livres pour adultes écartés quand le catalogue les signale
- Corbeille : récupérer un objet supprimé pendant 30 jours
- Traduction de l'aide et des textes légaux ; tarifs, parrainage et boutons non fonctionnels masqués

## 🔄 En cours
- Choisir le serveur (Base44 ou Supabase) : comptes réels, base de données, paiement

## 📥 À faire (par priorité)
1. Connexion Google : créer l'identifiant client, l'autoriser pour le site, le coller dans `GID` (`index.html`)
2. Paiement : PayPal ou Stripe en mode test, puis abonnements 2 € / 3,50 € / 6,90 €
3. Quotas et parrainage côté serveur (+10 emplacements par ami abonné)
4. Photo d'une étagère : reconnaître les titres (IA, serveur requis)
5. Déplacer un livre : nouvelle photo et comparaison avant / après
6. Notes et avis publics
7. Nouveautés et meilleures ventes, suivi des commandes
8. Vidéo de démonstration et vraies captures d'écran
9. Choisir le logo et le nom (voir l'espace de pilotage privé › Identité) et vérifier leur disponibilité
10. Faire relire les textes légaux ; vérifier les droits des couvertures
11. 5 interviews de lecteurs ; tester trois applis proches avec 100 à 200 livres
12. Connexion Apple (compte développeur payant)
13. Chatbot intelligent, bibliothèque 3D générée depuis une photo, appli mobile native
- Refonte immersive : chantier 40 (fondations : mur, bois, laiton, ambiances) fait. Suivants : accueil en meuble et livre qui s'allume, fiche, ajouter, rangements, profil.

- [x] Chantier 41 : l'accueil devient le meuble (tranches dessinées, livre cherché allumé, choix du meuble, vue en liste). Style immersif seulement.
- [x] Chantier 42 : retouches du meuble (blanc au lieu du crème, titres entiers sur les tranches, boutons pour choisir le meuble).
- [x] Chantier 43 : une seule apparence, blanche et épurée (Soir, Automatique et styles classiques retirés ; section « styles » retirée du site).
