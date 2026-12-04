# Musée des Réussites de l'Humanité 2006–2046

Projet de l'équipe pour **La Nuit de l'Info 2026** (20e édition), sujet national : *créer votre musée des réussites de l'Humanité*.

Nous revenons de 2046. Ce musée expose ce dont nous nous souvenons : des réussites réelles (2006–2026) et des « souvenirs du futur » (2026–2046, des œuvres fictives toujours signalées comme telles).

- **Application** : `https://<votre-app>.onrender.com` *(à compléter après déploiement)*
- **Code** : `https://github.com/<equipe>/musee-2046` *(à compléter)*

| Page | Contenu | Défi |
|---|---|---|
| `/` | Accueil, collections, copilote « Le Guide », jeu Pingu | Sujet national, Copilote IA, Pingu (KPS), Red Bull |
| `/copilote` | Comment marche notre copilote ? | Copilote IA |
| `/portes` | La Salle des Portes Temporelles (labyrinthe laser) | Lasergame Evolution |
| `/live` | Vue visiteur des parties en cours | Lasergame Evolution (bonus) |
| `/archives` | Les Archives Scellées de 2046 (escape game) | Cyber Escape Challenge (AMAN) |

---

## Lancer en local

```bash
npm install
echo "AI_API_KEY=gsk_..." > .env      # facultatif : sans clé, le copilote passe en mode sans IA
npm start                              # http://localhost:3000
```

## Déployer sur Render

1. Pousser ce dépôt sur GitHub (le fichier `.env` est ignoré par git : **ne jamais committer la clé**).
2. Sur Render : *New → Blueprint*, choisir le dépôt (le fichier `render.yaml` configure tout). Sinon : *New → Web Service*, build `npm install`, start `npm start`.
3. Dans *Environment*, ajouter `AI_API_KEY` = la clé Groq.
4. Vérifier `https://<app>.onrender.com/api/status` : la réponse doit contenir `{"ia":true,...}`.

> Sur l'offre gratuite, Render met le service en veille après 15 min d'inactivité (environ 30 s de réveil) et les classements sont remis à zéro à chaque redémarrage. Ouvrez le site quelques minutes avant l'évaluation.

Variables facultatives : `AI_API_URL` (toute API compatible OpenAI), `AI_MODEL` (par défaut `llama-3.3-70b-versatile`), `TRUST_PROXY_HOPS` (nombre de proxys devant l'appli : essayer `1`, puis vérifier que le champ `ip` de `/api/status` affiche bien votre IP publique ; le limiteur de débit ne peut alors plus être contourné en falsifiant `X-Forwarded-For`).

---

## Défi « Copilote IA » (École polytechnique de Sousse)

**Besoin ciblé** : discuter simplement avec un Guide qui connaît les œuvres et les salles du musée.

- Accessible sur la page d'accueil dans une fenêtre flottante, ouvrable depuis le bouton en bas à droite ou depuis le bouton du bandeau d'accueil.
- **Interface** : une seule zone de message, sans réglages ni questionnaire. Entrée envoie le message ; Maj+Entrée ajoute une ligne. Le Guide garde le fil de la discussion pendant la visite de la page.
- **Sécurité et confidentialité** : le navigateur appelle `/api/copilot`, jamais directement l'API IA. Le serveur limite le débit à 30 requêtes par 10 min et par IP, chaque message visiteur à 400 caractères, l'historique envoyé à 9 messages et l'appel IA à 12 s. La clé reste côté serveur, les échanges ne sont pas stockés.
- **Mode hors ligne** : si l'IA est indisponible, le Guide répond à partir du catalogue (mots-clés) et garde en tête la dernière œuvre évoquée, pour répondre à « Est-ce que c'est réel ? », « Dans quelle salle ? »… L'IA est retentée à chaque nouveau message.
- **Sobriété** : un appel IA par message, réponse limitée à 250 tokens ; seul le contexte récent est renvoyé.
- **Limites** : il connaît le catalogue du musée, signale les œuvres fictives et redirige les questions très éloignées du musée.
- **Accessibilité** : utilisation au clavier, labels, zone `aria-live`, focus visible et respect de `prefers-reduced-motion`.
- Page `/copilote` : fonctionnement, données transmises et limites.

**Exemple de discussion** : « Parle-moi de la base lunaire » → « Est-ce que c'est réel ? » Le Guide garde le contexte et précise qu'il s'agit d'un souvenir fictif du futur.

## Défi « Lasergame Evolution » (Lycée Louise Michel, BTS SIO)

**Lancer une partie** : `/portes` → pseudo → mode (Solo, Bots, Duo local) → « Lancer la partie ». Bouton « Aide et règles » et section « Comment jouer » sur la page.

- Labyrinthe 2D généré à partir d'une graine. Par défaut, c'est le **labyrinthe du jour**, le même pour tous, donc les classements sont équitables. L'option « aléatoire » donne une partie non classée.
- **Portes** : 26 portes sur 5 époques (couleurs 2006, 2016, 2026, 2036, 2046). Chacune possède **3 effets qui tournent toutes les 15 s**, et environ 35 % sont grises (« ? ») : elles ne révèlent rien avant d'être traversées.
- **15 effets** : +50, −30, commandes inversées, points inversés, téléportation, turbo, ralenti, laser triple, laser rebondissant, son surprise, brouillard, chrono gelé, bouclier (accessoire), chapeau (accessoire, +25), perte des commandes.
- **Murs** : les vitrines fissurées se détruisent au laser (+5) pour créer des raccourcis. Certaines sont **fausses** et ont exactement la même apparence : le tir ricoche, le joueur est sonné et perd 5 s.
- **Classements serveur** : score, nombre de portes, meilleur temps de sortie (top 15). Statistiques de fin de partie : score, portes, tirs, actions (appuis de touches).
- **Anti-triche** : chaque partie classée reçoit un jeton du serveur au lancement (`/api/partie`). Un score n'est accepté qu'avec ce jeton, une seule fois par joueur, et s'il est cohérent avec le temps réellement écoulé (temps de sortie minimal, nombre de portes et score plafonnés). Une porte ne se déclenche qu'en y entrant : rester dessus ne rapporte rien.
- **Modes** : Solo, **Bots gardiens** (3 bots qui patrouillent et tirent en ligne de mire), **Duo local** (flèches + Entrée / ZQSD + Espace).
- **Mobile** : croix directionnelle et bouton de tir tactiles sous le labyrinthe. Le jeu tourne à la même vitesse sur un écran 60 Hz ou 120 Hz.
- **Vue visiteur** `/live` : les positions en direct (4 fois par seconde), transmises en Server-Sent Events.
- Musique et bruitages **synthétisés en direct avec WebAudio** (aucun fichier, libres de droits).

### Séquences et actions cachées (pour le jury)

| Déclencheur | Effet |
|---|---|
| Traverser 3 portes d'époques consécutives dans l'ordre : 2006 → 2016 → 2026 **ou** 2026 → 2036 → 2046 | « Chronologie respectée » : +150 |
| Traverser 3 portes **différentes** de la **même** époque d'affilée | « Boucle temporelle » : toutes les portes « ? » et les fausses vitrines (en rouge) sont révélées pendant 20 s |
| Portes 2046 → 2036 → 2026 → 2016 d'affilée | « Retour vers le passé » : 20 s rendues au chrono |
| 5 portes en moins de 12 s | « Rush temporel » : points ×2 pendant 15 s |
| Code Konami ↑ ↑ ↓ ↓ ← → ← → B A (AZERTY ou QWERTY) | « Mode 2046 » : laser arc-en-ciel qui détruit **tous** les murs pendant 10 s |
| Taper `redbull` en jeu | « Red Bull donne des ailes » : vitesse ×1,6 pendant 10 s |
| Une porte « ? » traversée | Elle révèle définitivement son époque |

## Défi « Pingu » (KPS) : la page HTML est le niveau

Sur l'accueil, bouton « 🐧 Lancer l'aventure de Pingu » (ou taper `pingu` au clavier n'importe où sur la page). Le jeu ne se charge qu'à ce moment-là.

**Histoire** : Pingu a fait le voyage jusqu'en 2046 avec nous, mais ses souvenirs se sont éparpillés dans le musée. Il doit récupérer 5 fragments, puis entrer dans le portail temporel qui s'ouvre au-dessus du pied de page. Chaque fragment débloque un souvenir.

**Éléments HTML détournés** (lus en direct dans le DOM : changer de filtre dans les collections modifie le niveau) :

| Élément HTML | Rôle en jeu |
|---|---|
| `h1`, `h2`, `h3`, `p`, `label`, cartes `.oeuvre`, panneaux, `footer` | Plateformes (on les traverse par-dessous, ↓ pour descendre) |
| `button`, liens `.btn` | Trampolines |
| `ul`, `ol` | Échelles (↑ / ↓ pour grimper) |
| `textarea`, `input`, `select` | Glace (on glisse) |
| Badges, années, chiffres clés (`.stats li`) | Blocs solides (murs) |
| Texte des paragraphes | Une boule de neige (X) **gèle un mot** du texte |
| Glitchs temporels (ennemis) | On les élimine en leur sautant dessus ou à la boule de neige |

Commandes : flèches ou ZQSD, Espace pour sauter, X pour la boule de neige, Échap pour quitter. Boutons tactiles sur mobile.

> Le pingouin est un dessin SVG original (`public/img/pingu.svg`). **Si KPS fournit son visuel officiel de Pingu, il suffit de remplacer ce fichier.**

## Défi « Cyber Escape Challenge » (AMAN Technologies)

Section `/archives`, reliée au musée : le dossier « Avenir », qui liste les inventions vues en 2046, a été scellé après un piratage. On l'ouvre en résolvant **3 énigmes**. Chacune propose des indices progressifs, et un chrono s'affiche à la fin.

Les réponses sont vérifiées par **empreinte SHA-256** côté client : lire le JavaScript ne donne pas les solutions. Le drapeau de l'énigme 2 est chiffré par XOR avec le mot de passe, il n'existe pas en clair dans le code.

### Solutions détaillées

**Verrou 1 (Cryptography)**. Message : `RlkgV0lITVlMUFVOWU9MIFUg...`
1. Le `=` final trahit du **Base64**. Décodé : `FY WIHMYLPUNYOL U WUWBY FU WFY XUHM FY NYGJM. YFFY MY HIGGY WBLIHIM.`
2. Indice « 20e édition » : **chiffre de César de décalage 20**. En reculant chaque lettre de 20 : `LE CONSERVATEUR A CACHE LA CLE DANS LE TEMPS. ELLE SE NOMME CHRONOS.`
3. Réponse : **`CHRONOS`** (casse et accents ignorés).

**Verrou 2 (Web Security : information laissée dans le code source)**
1. Afficher le code source (Ctrl+U) ou inspecter le formulaire de l'intranet : un commentaire HTML oublié contient `identifiant : conservateur / mot de passe : Lune2042!`.
2. Se connecter avec ces identifiants. L'intranet affiche la note interne.
3. Réponse : **`FLAG{VITRINE_2042}`**.
Leçon : ne jamais laisser d'identifiants ni de commentaires sensibles dans du code envoyé au navigateur.

**Verrou 3 (Digital Forensics / Network)**
1. Dans le journal, chercher une IP qui enchaîne plusieurs `401` puis un `200` sur `/intranet/login` (attaque par force brute réussie), puis télécharge `avenir.zip`.
2. `77.12.200.6` échoue sans jamais réussir, `192.168.1.20` réussit du premier coup (utilisateur légitime) et `185.24.20.64` est un leurre qui ressemble au pirate.
3. Réponse : **`185.42.20.46`**.

## Défi « Red Bull » : moins de 300 Mo de mémoire

Mesure dans Chromium (`performance.memory.usedJSHeapSize`) : **environ 10 Mo de tas JavaScript**, que ce soit sur l'accueil ou pendant une partie du labyrinthe, soit environ 30 fois moins que la limite. Côté serveur, le processus Node tourne autour de 60 Mo.

Techniques utilisées :
- **Zéro framework, zéro dépendance front** : HTML, CSS et JavaScript natifs. Une seule dépendance serveur (`express`).
- **Chargement à la demande** : le moteur du jeu Pingu (`pingu.js`) n'est téléchargé que lorsqu'on clique sur « Jouer ». Chaque jeu vit sur sa propre page.
- **Aucune image matricielle, aucune police web, aucun fichier audio** : SVG de quelques centaines d'octets, polices système, sons synthétisés par WebAudio.
- **Décor du labyrinthe mis en cache** dans un canvas hors écran, redessiné seulement quand un mur change ; particules et lasers filtrés à chaque image (aucune accumulation).
- **Pas de fuite** : le jeu Pingu retire tous ses éléments et écouteurs à la sortie ; le HUD n'est réécrit que s'il change.
- **Données sobres** : collection en JSON de 7 Ko, mise en cache HTTP 1 h ; Server-Sent Events au lieu d'une bibliothèque WebSocket.
- **Copilote à mémoire bornée** : seuls les 9 derniers messages sont envoyés au serveur ; rien n'est stocké côté serveur.

---

## Architecture

```
server.js                 Express : statiques, /api/copilot (proxy IA), /api/scores, /api/live (SSE)
public/
  index.html              Accueil + copilote + collections + jeu Pingu
  copilote.html           Comment marche notre copilote ?
  portes.html, live.html  Labyrinthe Lasergame + vue visiteur
  archives.html           Cyber Escape
  data/collection.json    18 œuvres, 5 salles (source unique pour le site ET l'IA)
  js/                     collection, copilot, pingu(-loader), portes(-core), live, archives
```
