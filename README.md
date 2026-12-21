# Red Knight — échecs en ligne

Site d'échecs inspiré de lichess, hébergé sur GitHub Pages, avec une base Supabase pour les comptes.

## Fonctionnalités

- **Partie rapide** : 9 cadences (bullet, blitz, rapide) avec appariement automatique.
- **Créer une partie** ou **défier un ami** : cadence, couleur, partie classée ou amicale, lien et code d'invitation.
- **Parties ouvertes** : liste en direct des offres en attente.
- **Contre l'ordinateur** : 4 niveaux. Le moteur tourne dans le navigateur, sans connexion.
- **Sur le même écran** : deux joueurs sur un seul appareil.
- **Pendules** avec incrément. Le temps est calculé par le serveur, donc identique chez les deux joueurs. La partie est annulée si le premier coup n'est pas joué dans les 30 secondes.
- **Avantage matériel** : pièces prises et score (+3, etc.).
- **Coordonnées** en bordure extérieure du plateau, centrées sur chaque case.
- **Reprise d'un coup** : demande pendant la partie, appliquée si l'adversaire accepte.
- **Revoir les coups** : liste cliquable, boutons ⏮ ◀ ▶ ⏭, flèches du clavier, retournement du plateau.
- Pré-coups, flèches de couleur (clic droit), sons, proposition de nulle, abandon, revanche, export PGN.
- **Entraînement** :
  - *Problèmes* : positions tirées de vraies parties, chargées en direct depuis l'API publique de lichess.org (16 thèmes, 3 niveaux), avec indice, solution, série et niveau « problèmes » gardés sur l'appareil, et problème du jour.
  - *Ouvertures* : 3 866 lignes nommées (base lichess chess-openings, domaine public), noms en français, recherche, étude coup par coup et mode « rejouer de mémoire ».
- **Comptes** : pseudo, e-mail et mot de passe, photo de profil, bio, mot de passe oublié.
- **Membres** : tous les joueurs inscrits (photo, pseudo, nom & prénom, Elo, parties, victoires/nulles/défaites, % de victoires, dernière partie, date d'inscription), recherche, 6 tris et filtre « en ligne » (présence en temps réel).
- **Classement Elo** : départ à 1500, facteur K 40 pendant les 30 premières parties puis 20.
- **Profil** : statistiques, courbe Elo, historique des parties (y compris contre l'ordinateur).
- **Préférences** : 12 jeux de pièces de référence (Wikipédia/cburnett, Merida, Alpha, Leipzig, Companion, Staunton, Maestro, Chessnut, Pictogramme, California, Tatiana, Chess 7), couleurs d'origine ou 4 palettes plus des couleurs libres (filtre bicolore), 10 plateaux classiques (lichess, chess.com, tournoi, bois…) et 10 plateaux style affiche, plus des couleurs libres et des cases hachurées, couleur d'accent, options de jeu. Elles sont enregistrées sur l'appareil et synchronisées avec le compte.
- Taille des cases fixe : 64 px sur ordinateur, 46 px sur mobile.

**Un compte est obligatoire pour entrer** : sans connexion, toutes les pages renvoient vers la connexion ou l'inscription (pseudo, e-mail, mot de passe). Un lien d'invitation ouvert sans compte mène à l'inscription, puis à la partie.

## Mise en route de Supabase (environ 10 minutes)

1. Créez un compte gratuit sur <https://supabase.com>, puis **New project** (région : Europe, par exemple Paris ou Francfort).
2. **SQL Editor** → **New query**. Collez tout le contenu de `supabase/schema.sql`, puis cliquez sur **Run**. Le message « Success » doit s'afficher.
3. **Project Settings** → **API** : copiez **Project URL** et la clé **anon public**. Collez-les dans `js/config.js` :
   ```js
   export const SUPABASE_URL = "https://xxxxxxxx.supabase.co";
   export const SUPABASE_ANON_KEY = "eyJhbGciOi...";
   ```
   Ces deux valeurs sont publiques par conception. La sécurité repose sur les règles du fichier SQL. Ne mettez jamais la clé `service_role` dans le site.
4. **Authentication** → **URL Configuration** :
   - *Site URL* : `https://queauem-eqeq.github.io/chess/`
   - *Redirect URLs* : ajoutez la même adresse.
5. Facultatif, **Authentication** → **Sign In / Providers** → **Email** : désactivez *Confirm email* pour que l'inscription soit immédiate, sans e-mail de confirmation. Le service d'e-mail gratuit de Supabase est limité à quelques envois par heure.
6. Publiez `js/config.js` sur GitHub. Le mode en ligne est alors actif.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page unique, dépendances chargées depuis jsDelivr |
| `css/app.css` | Design (noir et crème, titres Anton, étiquettes JetBrains Mono) |
| `js/app.js` | Routeur des pages |
| `js/game-ui.js` | Plateau, pendules, matériel, liste et navigation des coups |
| `js/views/*.js` | Pages : accueil, partie en ligne, ordinateur, profil, classement, réglages, connexion |
| `js/engine-worker.js` | Moteur de l'ordinateur (alpha-bêta et recherche de calme) |
| `js/pieces.js`, `pieces/` | Les 12 jeux de pièces (SVG) et leurs crédits |
| `js/prefs.js` | Préférences, plateaux et palettes |
| `js/supa.js` | Connexion Supabase, comptes, photos |
| `js/views/training.js`, `puzzles.js`, `openings.js`, `js/training-data.js`, `data/ouvertures.tsv` | Section Entraînement |
| `supabase/schema.sql` | Tables, sécurité, fonctions de jeu, calcul Elo |

## Sécurité

- Les tables sont en lecture publique, comme sur lichess : les parties et les profils sont visibles par tous.
- Toute écriture passe par des fonctions SQL qui vérifient que c'est bien votre tour, votre partie et le bon numéro de coup. Elles calculent aussi le temps et l'Elo côté serveur.
- Un joueur ne peut modifier que son pseudo, sa photo, sa bio et ses préférences. Il ne peut pas toucher à son classement.
- Limite connue : la légalité des coups est vérifiée par le navigateur, pas par le serveur. C'est suffisant entre joueurs de bonne foi.

## Licences

Le plateau vient de [chessground](https://github.com/lichess-org/chessground) (GPL-3.0) et les règles de [chess.js](https://github.com/jhlywa/chess.js) (BSD-2).

Logo et illustration : cavalier « Red Knight », redessiné tout en angles d'après le cavalier du jeu Companion (David L. Brown, freeware).

Jeux de pièces (dessins diffusés par [lichess](https://github.com/lichess-org/lila/blob/master/COPYING.md)) : cburnett — Colin M.L. Burnett (GPLv2+) ; Merida et Leipzig — Armando Hernández Marroquín (GPLv2+ / freeware) ; Alpha — Eric Bentzen (usage personnel non commercial) ; Companion — David L. Brown (freeware) ; Staunty et Maestro — sadsnake1 (CC BY-NC-SA 4.0) ; Chessnut — Alexis Luengas (Apache 2.0) ; Kiwen-suwi — neverRare (CC BY 4.0) ; California — Jerry S. (CC BY-NC-SA 4.0) ; Tatiana — sadsnake1 (CC BY-NC-SA 4.0) ; Chess 7 — Style-7 (freeware).

## Publier une mise à jour

Avant chaque publication, lancez `python3 outils/version.py` : il ajoute un numéro de version aux fichiers JS et CSS pour que les navigateurs chargent tout de suite la nouvelle version.
