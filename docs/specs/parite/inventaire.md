<!-- Inventaire de parité fait le 2026-12-02 sur main (1c6a2d4), en lecture seule, sans build ni exécution. -->

# Inventaire de parité de UnknownSecret (`/home/debian/UnknownSecret`)

J'ai tout lu en lecture seule. `node_modules` est absent et rien n'a été exécuté, à part `git` et un script Python qui lit `unicode_denylist.json` pour compter la taille des jeux de caractères. Sur le dépôt : 112 commits, tags v1.0.0, v1.0.1 et v1.0.2, un seul auteur (WireSwarm), et un arbre de travail propre.

Les trois choses à savoir avant de lire le détail :
- **Les caractères interdits ne fonctionnent pas** sur le jeu de caractères standard, à cause d'un nom de paramètre incorrect (§6, point 1). C'est un défaut de l'existant : il faut le corriger, pas le reproduire.
- **Trois sorties réseau** empêchent l'outil d'être entièrement statique : les polices Google, l'inspecteur de caractères qui ouvre compart.com, et la dépendance suspecte `wrangler2`.
- **Le test de compatibilité Unicode** propose un mot de passe à poser sur un vrai compte, alors qu'il est généré avec `Math.random`.

---

## 1. Arborescence et rôle des fichiers

| Fichier | Lignes | Rôle |
|---|---|---|
| `index.html` | 22 | `lang="en"` figé. `<meta name="darkreader-lock">` et `color-scheme: dark`. Préconnexion et feuille de style **Google Fonts** (Noto Sans, Noto Sans Math, Symbols, Symbols 2) l.11-15. Favicon `/favicon.svg` l.7, alors que ce fichier a été **supprimé** au commit 2acc613 (donc erreur 404). |
| `vite.config.js` | 13 | Plugin React. `viteSingleFile()` seulement si `VITE_SINGLE_FILE=true`. `base: './'`. |
| `wrangler.toml` | 5 | Cloudflare **Pages** : `name="unknownsecret"`, `pages_build_output_dir="./dist"`. |
| `package.json` | 35 | Version 1.0.2. Scripts : `dev`, `build`, `single` (= `VITE_SINGLE_FILE=true vite build`), `lint` (eslint), `preview`. Aucun script de test ni de déploiement. |
| `README.md` | 49 | Ses promesses : « zero-trace », support UTF-8 complet, analyse d'entropie en temps réel avec zxcvbn dans un Web Worker, historique de session « wipes itself clean… No local storage, no logs », génération par octets, longueur aléatoire, caractères obligatoires, ratio ASCII minimum « anti-tofu ». Bun obligatoire. Instance publique **https://unknownsecret.pages.dev**. |
| `eslint.config.js` | 29 | Règles recommandées JS, react-hooks et react-refresh. `no-unused-vars` ignore les noms `^[A-Z_]`, ce qui laisse passer les icônes importées mais inutilisées. |
| `bun.lock` | 613 | La section workspace déclare toutes les dépendances en `"latest"`, ce qui ne correspond pas aux versions fixées dans `package.json`. |
| `scripts/scan_unicode_ranges.js` | 83 | Script Node lancé à la main pour régénérer `src/data/unicode_denylist.json`. Il exclut les surrogates, les zones privées, U+FFF0-FFFF, les contrôles C0/C1, les non-caractères et les points non assignés (`\p{Cn}`, selon la version Unicode de Node). |
| `src/main.jsx` | 10 | Point d'entrée, avec StrictMode. |
| `src/App.jsx` | 150 | Mise en page : en-tête, panneau générateur, colonne de droite à onglets Configuration/Historique, historique en `sessionStorage`, langue en `localStorage`, avertissement `beforeunload`. |
| `src/App.css` | 307 | Mise en page, onglets, menu, modale. Un seul point de rupture : 1100px. |
| `src/index.css` | 949 | Variables de thème et ~100 classes utilitaires **écrites à la main**, qui imitent Tailwind sans l'être (avertissement l.1-15). Scrollbars et animations. |
| `src/components/generator/GeneratorPanel.jsx` | **2141** | Composant principal. Il porte la sortie du mot de passe, l'inspection, la copie, les préréglages (import/export), la logique de pool et de pondération, et **tout le panneau de configuration**, rendu par portail dans la colonne de droite. |
| `.../EntropyMeter.jsx` | 240 | Paliers de force, couleurs, taille UTF-8 éditable, combinaisons, bits. |
| `.../PasswordStats.jsx` | 626 | Cartes de statistiques, Bcrypt/Compatibilité, panneaux d'information, worker zxcvbn, temps de cassage. |
| `.../UnicodeChecker.jsx` | 364 | Carte repliable « Unicode Compatibility Check » en 3 étapes. |
| `src/components/history/HistoryPanel.jsx` | 232 | Historique de session. |
| `src/components/ui/*` | Button 17, GlassCard 9, Input 41, Slider 24, Toggle 16, HelpPopover 187, TopMenu 128 | Composants d'interface génériques. |
| `src/components/showcase/HelpShowcase.jsx` + `Showcase.css` | 122 + 220 | **Code mort** (import commenté dans App l.8 et 55-57, 124-144). En-tête « DO NOT DELETE ». |
| `src/data/default_presets/defaults.json` | 36 | Trois préréglages par défaut : Basic, Extended, Full. |
| `src/data/unicode_denylist.json` | 3655 | 730 plages, générées le 2026-02-01. |
| `src/i18n/index.jsx` | 21 | Contexte de langue. `t(clé, arg)` retombe sur l'anglais puis sur la clé, et accepte des valeurs-fonctions. |
| `src/i18n/translations.js` | 518 | Toutes les chaînes FR et EN. |
| `src/utils/passwordGen.js` | 431 | Logique pure de génération. |
| `src/utils/storage.js` | 49 | Hooks `useLocalStorage` et `useSessionStorage`. |
| `src/utils/zxcvbnWorker.js` | 11 | Web Worker zxcvbn. |

**À quoi sert le build `single`** : il produit un unique `index.html` qui embarque tout le JS et le CSS, pour un usage portable ou hors ligne. Deux réserves, que je n'ai pas pu vérifier puisque je n'ai rien buildé :
- La feuille Google Fonts reste un lien externe.
- Le worker (`new Worker(new URL(...), {type:'module'})`, PasswordStats.jsx:15) n'est probablement pas intégré au fichier. De plus, les workers de type module sont généralement bloqués en `file://`. L'analyse zxcvbn ne fonctionnerait alors pas dans cette version.

---

## 2. Inventaire fonctionnel de l'interface

### 2.1 En-tête (App.jsx:62-73, TopMenu.jsx)
- Logo `ShieldCheck` avec le titre « UnknownSecret » en dégradé. Le sous-titre est codé en dur par un ternaire, sans passer par `t()` (App.jsx:69) : « Générateur de mots de passe premium » / « Premium Password Generator ».
- L'en-tête flotte en permanence (`animate-float` 6s, index.css:76-92).
- Menu hamburger (TopMenu.jsx:60-68), avec `aria-expanded` ; un clic à l'extérieur le ferme.
  - Langue : boutons « 🇫🇷 FR » et « 🇬🇧 EN ».
  - Lien « Code source / Source Code » vers https://github.com/WireSwarm/UnknownSecret (`_blank`, `noopener`).
  - « À propos / About » est **désactivé** (TopMenu.jsx:115, opacité 0.35). La modale About existe malgré tout : version **« 1.0.1 » codée en dur** alors que le paquet est en 1.0.2, et des étiquettes de stack React, Vite, zxcvbn, Web Crypto API.

### 2.2 Colonne de droite à onglets (App.jsx:80-121)
- Onglet « Configuration » (libellé **non traduit**, App.jsx:89) et onglet « Historique/History » avec une **pastille** indiquant le nombre d'entrées.
- Onglet actif par défaut : Configuration. Les deux contenus restent montés et sont masqués avec `display:none`.

### 2.3 Carte de sortie du mot de passe (GeneratorPanel.jsx:899-1099)
- **Champ principal** en lecture seule (`type=password` tant que le mot de passe est masqué), texte animé « radiant ». **Un clic sur le champ copie le mot de passe** (l.1012).
- Boutons à droite :
  - Loupe « Inspecter les caractères » : passe en mode inspection et force l'affichage.
  - Œil « Afficher/Masquer ».
  - Dé « Régénérer » (SVG personnalisé, l.4-28).
- **Mode inspection** (l.903-1003) :
  - Chaque caractère devient un `<span>`, agrandi ×2.5 au survol.
  - Un curseur-suiveur affiche une icône ExternalLink.
  - Le défilement est automatique sur les bords (zone de 60px, vitesse max 6px par frame).
  - Info-bulle : « U+XXXX - Click to inspect » (en anglais, non traduit).
  - **Un clic ouvre `https://www.compart.com/en/unicode/U+XXXX`** (l.931) puis quitte l'inspection.
  - Les espaces sont affichés comme espaces insécables.
- **Bouton statistiques** (BarChart2) : affiche ou masque les statistiques. Fermées par défaut.
- **Bouton Copier** : « Copier / Copy Password ». Il devient vert **« Copié ! / Copied! »** avec une coche pendant 2s (l.1060-1069). La **première** copie d'un mot de passe donné l'ajoute à l'historique ; les copies suivantes du même mot de passe ne le rajoutent pas (`hasBeenCopied`).
- **Effet « scramble » pendant le glisser du curseur de longueur** (l.279-309) : du texte aléatoire si le mot de passe est visible, sinon des puces « • » sur la longueur du curseur, avec la classe `animate-pulse` (non définie, voir §6). Il signale qu'une génération est en attente.

### 2.4 EntropyMeter (EntropyMeter.jsx)
Paliers calculés sur l'**entropie effective**, divisée par 2 si l'option post-quantique est active (l.19) :

| Bits | Libellé FR / EN | Couleur |
|---|---|---|
| <20 | Très Faible / Very Weak | `#EF4444` |
| 20-40 | Faible / Weak | `#F97316` |
| 40-60 | Moyen / Medium | `#FBBF24` |
| 60-100 | Fort / Strong | `#4FD8FF` |
| 100-500 | Excellent | `#10B981`, halo dès >100 |
| 500-2000 | Excessif / Overkill | `#8b5cf6` |
| 2000-15000 | Paranoïaque / Paranoiac | `#D946EF` |
| ≥15000 | Démon Absolu / Absolute Demon | texte `#0a0a0a` avec halo or `#FFD700`, barre noire à rayures or animées (`helixMove` 60s) |

Géométrie de la barre :
- Piste de largeur `calc(50% - 136px)`, partant de `left:136px`. Son opacité passe à 0.3 au-delà de 100 bits.
- Remplissage par palier : 5→20 %, 20→40 %, 40→60 %, 60→80 %, 80→100 % (saturé à 125 bits), puis 75 % et 100 % de la ligne pour Overkill et au-delà (l.26-88). La barre « déborde » volontairement de la piste.

Lignes de détail :
- « Taille (utf-8) : N octets » : un clic ouvre une saisie numérique et active le **mode par octets** avec cette cible (l.120-150).
- « Comb. : » en notation scientifique `en-US` à 3 chiffres significatifs.
- « Entropie : N bits », suivi de « (PQ) » si l'option est active.
- Étiquette « Niveau de sécurité / Security Strength ».

### 2.5 PasswordStats (PasswordStats.jsx)
**Ligne 1**, repliable, 5 cartes : Minuscules, Majuscules, Chiffres, Emojis, Symboles, avec leur compte.
- « Symboles » regroupe **tout le reste**, y compris é, α, etc. (l.82).
- Les emojis ne sont comptés que si le jeu actif est ≥ `emojis` (GeneratorPanel l.1087).

**Ligne 2**, toujours visible :
- **Bcrypt** : vert si ≤72 octets, sinon jaune « caution ». Un clic affiche le panneau bleu « Compatibilité Bcrypt ». Si >72 octets, un panneau jaune « Limite d'octets dépassée » propose le bouton **« Limiter à 72 octets / Set to 72 Bytes »**, qui active le mode par octets avec la valeur 72.
- **Compatibilité** : vert si le jeu actif est ≤ `ascii_extended` ou si le jeu standard est désactivé, sinon jaune. Le panneau « Compatibilité Unicode » propose, en cas de risque, « Risque de compatibilité détecté » et le bouton **« Aller à la vérification »**, qui ouvre la carte UnicodeChecker et y fait défiler la page (GeneratorPanel l.1091-1097).

Code couleur des cartes : actif = vert `#34D399`/`#10B981` avec coche ; caution = jaune `#FACC15`/`#EAB308` avec triangle ; neutre = gris.

**Section zxcvbn**, repliable :
- « Analyse de sécurité » avec 4 temps de cassage :
  - Fuite de données (sécurité faible), 10B/sec.
  - Fuite de données (sécurité forte), 10k/sec.
  - Tentatives illimitées, 10/sec.
  - Tentatives limitées, 100/hour.
- Chacun a sa propre HelpPopover.
- Mise en forme des durées (l.576-591) : Instantanément, N secondes, minutes, heures, jours, ans, puis Des siècles, Des millénaires, Des millions d'années, Des milliards d'années, Âge de l'univers.
- Avec l'option PQ, la durée affichée est √(secondes) et une mention « (PQ: √Time) » apparaît en bleu.
- Pendant le calcul, chaque valeur est remplacée par un texte brouillé animé de 10 à 14 caractères (indicateur de chargement).
- Un bloc explicatif « Algorithme : zxcvbn » avec une note.
- L'avertissement `feedback.warning` est affiché en rouge, **en anglais brut** (zxcvbn ne traduit pas).
- **Non affichés** : `score` et `feedback.suggestions`.
- Animations d'entrée échelonnées (`spectacularEntrance`, 350 à 650 ms).

### 2.6 Préréglages (GeneratorPanel.jsx:1100-1446)
**« Configurations personnalisées »** :
- Bouton Importer : sélecteur de fichier `application/json`, ou **glisser-déposer n'importe où dans la page** avec une surcouche « Déposer un fichier JSON pour importer ».
- Bouton Exporter : désactivé s'il n'y a aucun préréglage. Il télécharge **`unknown_secret_presets.json`** au format `[{name, activeSet, configDiff}]`, où `configDiff` ne contient que les clés différentes de `DEFAULT_CONFIG` (l.642-670).
- Bouton « Effacer » à triple confirmation : Effacer → Sûr ? → VRAIMENT ?, rouge pendant la confirmation, remise à zéro après 3s à chaque étape (l.620-633).
- Bouton « + Sauvegarder / Save Current » : ouvre un champ de nom (Entrée ou ✓ pour valider, poubelle pour annuler).
- Les pastilles de préréglage s'agrandissent au survol ; la pastille active a une barre gauche lumineuse et un zoom de 1.05.
- **Maintenir Shift** affiche une surcouche de suppression sur chaque préréglage utilisateur, avec l'indication « Maintenez Shift pour supprimer des préréglages ».
- Import en conflit (même nom, sans tenir compte de la casse) : une modale « Préréglages en double » liste les doublons en jaune et propose **Écraser** ou **Ignorer les doublons**. Un clic sur le fond ou sur X annule. Un JSON invalide déclenche un `alert()`.

**« Configurations par défaut »** : Basic, Extended et Full, chargées depuis `defaults.json` via `import.meta.glob` (l.260-277). Les noms ne sont **pas traduits**.

Le préréglage actif est **détecté automatiquement** en comparant par `JSON.stringify` la configuration et `activeSet` (l.171-178).

### 2.7 Carte « Vérification de compatibilité Unicode » (UnicodeChecker.jsx)
- Repliée par défaut. Avertissement jaune « Risque de blocage de compte ».
- Étape 1 : le champ « Mot de passe Unicode » contient 10 caractères ASCII et un suffixe cunéiforme ou hiéroglyphique tiré parmi 17 (l.33-36). Statut « ✅ UTF-8 valide », boutons dé et copier.
- Étape 2 : rappel compact du même mot de passe, avec un bouton copier.
- Étape 3 :
  - « Avec U+FFFD » (même base + `\uFFFD`), statut « ❌ Contient … ».
  - « Sans suffixe Unicode » (base seule), statut « ❌ Caractère requis manquant ».
- Conclusion « ✅ Si les 3 étapes réussissent… » sur fond vert.
- Chaque bouton copier passe en vert avec une coche pendant 2s.

### 2.8 Panneau Configuration (portail, GeneratorPanel.jsx:1453-2139)
- En-tête « Configuration » et bouton « Réinitialiser », qui remet `DEFAULT_CONFIG` et `activeSet='ascii'` (l.634-639).
- **Longueur** : « Longueur du mot de passe » affiché sous la forme `valeur / max`.
  - La valeur et le max sont **éditables par un clic** (validation par Entrée ou perte de focus, entier >0, minimum 4 si la compatibilité est active).
  - Une longueur supérieure au max relève le max. Un max inférieur à la longueur réduit la longueur.
  - Ces deux éditions **quittent le mode par octets**.
  - En longueur aléatoire, l'affichage devient `~N (longueur réelle)`.
  - Curseur : min = 4 si `ensureCommon`, sinon 1 ; max = `maxPossible`. La génération n'a lieu qu'au **relâchement** (souris ou tactile), l.1529-1545.
- **Groupe ASCII**, encadré pointillé avec l'étiquette verte « ASCII » et une pomme au stade 1 :
  - 5 cases : Minuscules (26), Majuscules (26), Chiffres (10), Symboles basiques (9 : `!@#$%^&*?`), Symboles avancés (24, **dont l'espace**). Les tooltips donnent ces comptes.
  - Si un jeu étendu est actif, les cases sont estompées en violet avec le badge « 🔒 Inclus dans <jeu> » (`#a78bfa`).
  - Cocher les 5 cases bascule `activeSet` sur `'ascii'` (ce qui correspond au préréglage « Extended »).
- **Jeux de caractères**, emboîtés, affichés du plus grand au plus petit (l.1593). Chaque bouton montre le nom, une pomme et le pourcentage de « All Unicode ». La tooltip donne la description et le nombre de caractères.

| Jeu | Contenu (passwordGen.js) | Taille que j'ai calculée |
|---|---|---|
| ascii (base) | U+0000-007F filtré | 95 (espace inclus) |
| ASCII Étendu | + U+0080-024F | 527 |
| Avec Symboles | + U+2000-206F, 20A0-20CF, 2100-214F, 2190-21FF, 2200-22FF | 1119 |
| Langues Actives | + grec, cyrillique, arménien, hébreu, arabe | 1945 |
| Avec Emojis | + U+1F300-1FAFF | 3816 |
| Tout Unicode | + U+0001-D7FF et E000-FFFD (BMP seulement) | 57457 |

  - Recliquer sur le jeu actif le désélectionne et revient aux 5 cases ASCII.
  - États visuels : actif (plein `--primary`), survolé (zoom 1.08), « inclus » par le survol (0.2), « enfant » de l'actif (0.15).
  - Pommes : extended = stade 0, symbols = 2, languages = 2, emojis = 3, all = 4 avec halo.
- **Options** :
  - « Longueur aléatoire (jusqu'à -**5%**) », pourcentage éditable de 0 à 100. Plage réelle : [⌊L·(1−d)⌋, L].
  - **« Assurer la compatibilité »**, activé par défaut, avec la description « Garantit au moins un caractère de chaque option… ». Il impose une longueur minimale de 4.
- **Avancé**, replié par défaut :
  - « Résistance Post-Quantique » : divise l'entropie affichée par 2 et met les temps de cassage à la racine carrée.
  - « Garantir ASCII (>= **5%**) » : n'est visible que si le jeu est Emojis ou Tout Unicode.
  - « Jeu de caractères personnalisé ». Dès qu'on tape quelque chose, le jeu standard est **désactivé** et le libellé devient « Ajouter des caractères au jeu » si le standard est réactivé.
  - Interrupteur « Inclure les caractères standards ».
  - « Augmenter prob. personnalisée (~**5%**) », de 0 à 100, plafonné à 99 dans le calcul.
  - « Caractères obligatoires » (placeholder `ex. @ö5`).
  - « Caractères interdits » (placeholder `ex. I1l0O`). Il n'existe **aucune exclusion des caractères ambigus en un clic**, seulement ce champ libre.
  - Conflit entre obligatoires et interdits : les deux champs passent en rouge, chacun reçoit un bouton « Supprimer le doublon », et un encadré jaune « Conflit détecté » liste les caractères concernés.
- Chaque option a une HelpPopover (clic, fermeture après 600ms hors survol ou par clic extérieur). La popover ajoute la classe `force-hover` à la carte parente.

**Valeurs par défaut** (`DEFAULT_CONFIG`, l.78-99) : longueur 50, 5 tokens ASCII, `ensureCommon: true`, `maxPossible: 128`, `lengthDeviation: 5`, `minAsciiPercent: 5`, `customWeight: 0`, `isPostQuantum: false`, **`targetByteSize: 72`**. Au premier lancement, l'outil est donc **en mode par octets (72 octets)** et non en mode longueur 50.

**Préréglages par défaut** (`defaults.json`) :
- Basic : longueur 32, 4 tokens sans les symboles avancés, max 72, mode longueur.
- Extended : `activeSet: "ascii"` avec la configuration par défaut.
- Full : `all_unicode`, longueur 256, max 1000, longueur aléatoire, `exclude: "\<>"`, qui est **sans effet** (voir §6).

**Absent de l'outil** : génération de phrases de passe, génération par motif, génération en lot, export des mots de passe, et l'utilisation du `score` zxcvbn.

### 2.9 Historique (HistoryPanel.jsx)
- Une entrée contient `{id, password, entropy, timestamp, favorite, name}`. L'entropie est stockée mais **jamais affichée**.
- Tri : favoris d'abord, puis les plus récents.
- Un clic sur une carte copie le mot de passe et affiche le toast « Copié dans le presse-papiers ».
- Actions par entrée : œil, étoile favori (jaune), poubelle (rouge), crayon pour renommer (Entrée ou perte de focus = enregistrer, Échap = annuler).
- L'heure est affichée avec `toLocaleTimeString()`. Le mot de passe est masqué par 16 puces.
- En-tête : œil global et « Effacer » (`window.confirm`, **les favoris sont conservés**).
- Message vide : « Aucun historique. » / « …apparaîtront ici quand copiés. »
- Si des favoris existent, l'application déclenche l'avertissement natif `beforeunload` (App.jsx:38-53).

---

## 3. Logique pure

- **Aléa** : `crypto.getRandomValues` sur un `Uint32Array(1)` suivi de **`% max`**, ce qui introduit un **biais de modulo** (passwordGen.js:202-206). Pour 57457 caractères, le biais relatif est d'environ 1e-5. Il faudra un tirage par rejet.
- **`Math.random`** est utilisé pour le scramble (cosmétique, sans conséquence), pour les ids d'historique, et **pour le mot de passe de test de UnicodeChecker** (UnicodeChecker.jsx:38-47, 162). Ce dernier cas est un problème réel.
- **Pool de caractères** (`buildCharset`, l.76-197) : jeux emboîtés selon une hiérarchie, filtrés par la denylist (recherche binaire), plages >1000 mises en cache. Il renvoie un **tableau de points de code** dédupliqué, ce qui gère correctement les emojis. Réutilisable presque tel quel.
- **Mode longueur** (l.329-430) :
  1. Remplissage uniforme.
  2. Construction des caractères requis : obligatoires, puis un caractère par classe active si `ensureRobustness`, puis ⌈L·p⌉ caractères ASCII si `ensureMinAscii`.
  3. Ces caractères écrasent des **positions uniques tirées au hasard**. La garantie d'un caractère par classe existe donc, mais elle est appliquée **par injection** et non par rejet.
  4. Le bloc rend la main à l'interface tous les 10 000 caractères.
- **Mode par octets** (l.242-327) : les caractères requis sont placés d'abord et ceux qui ne tiennent pas sont abandonnés silencieusement. Le remplissage se fait ensuite tant qu'il reste de la place, en filtrant le pool aux caractères assez petits quand il reste moins de 4 octets. Fisher-Yates mélange le tout. Ce mode ignore la longueur aléatoire et le ratio ASCII.
- **Entropie** : `bitlength(BigInt(N)**L)`, c'est-à-dire ⌊L·log2 N⌋+1, ce qui surestime d'environ 1 bit. Au-delà de 50 000 caractères, le calcul passe à `L·log2 N`. Les combinaisons sont renvoyées en BigInt.
- **Noyé dans les composants** :
  - Pondération du jeu personnalisé : k = ⌈P·S / (C·(1−P))⌉ copies (GeneratorPanel l.397-425).
  - Construction de l'objet `activeGroups`, conversion entre tokens et cases (l.524-548, 596-614).
  - Diff d'export et fusion d'import (l.642-701).
  - Paliers d'entropie (EntropyMeter).
  - Statistiques par classe, raccourci zxcvbn (longueur ≥40 ou estimation >130 bits → résultat **factice** à 1e25 s, PasswordStats l.36-47), mise en forme des durées.
  - Taille UTF-8 via `TextEncoder`.
- **zxcvbn** : utilisé uniquement pour `crack_times_seconds` et `feedback.warning`, dans un Worker, avec un anti-rebond de 600ms.

---

## 4. Persistance et réseau

| Clé ou appel | Où | Contenu |
|---|---|---|
| `localStorage.usr_gen_params` | GeneratorPanel l.74, 110-132, 311-317 | `{config, activeSet}`, y compris include, exclude et jeu personnalisé |
| `localStorage.usr_gen_presets` | l.75, 134-141, 322-324 | préréglages utilisateur |
| `localStorage.app_language` | App.jsx:15 | `'fr'` ou `'en'`. Par défaut, `navigator.language` commençant par fr donne fr, sinon en. |
| `sessionStorage.password_history` | App.jsx:14 | **les mots de passe en clair**, ce qui contredit en partie le README (« No local storage ») |
| Google Fonts (CSS et woff) | index.html:11-15 | requête externe à chaque chargement, qui expose l'IP et le referer |
| `window.open(compart.com/…U+XXXX)` | GeneratorPanel.jsx:931 | **envoie un point de code du mot de passe à un tiers**, sans `noopener` |
| Lien GitHub | TopMenu.jsx:5, 98-108 | externe, déclenché par l'utilisateur |
| Presse-papiers | GeneratorPanel l.473, HistoryPanel l.68, UnicodeChecker l.177 | `writeText` sans `await`, sans gestion d'erreur, **jamais vidé** |
| Fichiers | export par Blob et `a[download]`, import par FileReader | local |

Absents : `fetch`, analytics, cookies, service worker, manifest PWA, paramètres d'URL, CSP ou `_headers`.

---

## 5. Langue, thème, responsive, accessibilité, raccourcis

- **Langues** : FR et EN (translations.js). Chaînes restées codées en dur :
  - « Configuration » (App:89), sous-titre et « History » par ternaire (App:69, 97).
  - « Click to inspect » (l.940), tooltips de l'EntropyMeter (l.120, 153, 158) et de « (PQ) ».
  - « Copy » (UnicodeChecker:90, 299), tooltips des cases (« 26 characters »), tooltip ASCII (l.1561, qui annonce à tort U+0000-00FF).
  - Noms des préréglages par défaut, `aria-label` « Help » et « Toggle menu ».
  - Clés inutilisées : `tab_config`, `tab_history`, `app_subtitle`.
  - `<html lang>` n'est jamais mis à jour.
- **Thème** : sombre uniquement (`color-scheme: dark`, Dark Reader verrouillé). Palette :
  - primaire indigo `79,70,229` ;
  - secondaire cyan `79,216,255` ;
  - tertiaire orange `249,115,22` ;
  - fond `#050612` avec dégradés maillés.
- **Responsive** : grille à une colonne, puis deux colonnes `5.2fr / 3fr` à partir de 1100px (App.css:303). Les classes `md:*` utilisées dans le JSX **n'existent pas** dans le CSS (seules les variantes `md-*` sont définies, index.css:814), donc ces adaptations ne s'appliquent jamais.
- **Accessibilité, points faibles** :
  - Les cases ASCII masquent leur `input` avec `display:none`, ce qui les rend **inaccessibles au clavier** (l.68).
  - Préréglages, cartes d'historique, valeurs éditables (longueur, max, %, octets) et en-tête de UnicodeChecker sont des `div` ou `span` avec `onClick`, sans rôle ni tabindex.
  - Les boutons-icônes de l'historique n'ont pas de libellé.
  - Pas de `prefers-reduced-motion`, alors que plusieurs animations tournent en continu.
- **Raccourcis** :
  - Maintenir **Shift** : mode suppression des préréglages (l.229-248, remis à zéro au blur).
  - **Entrée** : valide les éditeurs en ligne.
  - **Échap** : annule le renommage dans l'historique.
  - Aucun raccourci global (régénérer, copier).

---

## 6. Bugs, fragilités et risques (lus dans le code)

1. **Les exclusions ne s'appliquent pas au pool standard** : l'appel passe `exclude/include` (GeneratorPanel.jsx:391-395) alors que la fonction attend `excludeChars/includeChars` (passwordGen.js:76). Les « Caractères interdits » n'agissent que sur le jeu personnalisé. L'exclusion `"\<>"` du préréglage Full est sans effet.
2. Les caractères injectés par `ensureRobustness` et `ensureMinAscii` **ignorent les exclusions et le jeu personnalisé seul** : avec un jeu personnalisé « ABC », le mot de passe contient quand même a-z, 0-9 et des symboles (passwordGen.js:366-400).
3. Avec seuls les symboles avancés cochés, l'injection pioche dans `CHAR_SETS.symbols`, qui contient aussi les symboles basiques (l.372-375, GeneratorPanel l.435).
4. **Entropie surestimée avec la pondération** : `charsetLen` compte les k copies du jeu personnalisé (GeneratorPanel l.416-418, passwordGen l.424). L'entropie ignore aussi les contraintes injectées et la réduction de pool en fin de mode par octets.
5. Biais de modulo dans `getRandomInt` (passwordGen.js:205).
6. **Mot de passe de test UnicodeChecker généré avec `Math.random`**, alors que l'utilisateur doit le poser sur un vrai compte (UnicodeChecker.jsx:38-47).
7. **Fuite vers compart.com** depuis l'inspecteur, avec `window.open` sans `noopener` (GeneratorPanel.jsx:931).
8. **Polices chargées depuis Google**, incompatible avec un outil statique sans tiers (index.html:11-15). `Inter` est déclarée (index.css:39) mais jamais chargée.
9. La denylist **laisse passer** des caractères invisibles ou piégeux : espace U+0020, U+00A0, U+00AD, U+200B, U+200D, **U+202E (RTL override)**, U+2066, U+2028, U+FEFF, et les marques combinantes U+0300 dans Tout Unicode. Vérifié sur le JSON. Les jeux Symboles et au-delà incluent la plage U+2000-206F.
10. Raccourci zxcvbn : dès 40 caractères, on affiche « Âge de l'univers » **sans calcul réel** (PasswordStats.jsx:36-47). `password.length` y compte des unités UTF-16.
11. Curseur manipulé au clavier : `onChange` lance le scramble mais aucune génération sans `mouseup` ou `touchend`, donc le scramble peut rester bloqué (Slider.jsx:399-400, GeneratorPanel l.1534-1544).
12. En mode par octets, `setSliderLength(res.password.length)` compte des unités UTF-16 et peut dépasser `maxPossible` (l.449-451).
13. Import sans validation de schéma (longueur absurde possible, `name` absent qui finit en `alert`), l.676-683. Le drop global n'accepte que `file.type === 'application/json'` (l.753).
14. Détection du préréglage actif par `JSON.stringify`, donc sensible à l'ordre des clés (l.175). Au tout premier lancement, `activeSet=null` : le préréglage « Extended » n'est pas mis en surbrillance alors que la configuration est identique.
15. Couleurs porteuses de sens perdues à cause de classes non définies : `text-green-500` (statut « valide » de UnicodeChecker, l.54), `text-amber-500` (« (PQ) », EntropyMeter l.160), `animate-pulse`, `animate-in…`, `md:*`, `bg-primary/10`, `text-[0.8em]`. Je l'ai vérifié par grep, pas visuellement.
16. Génération déclenchée à chaque frappe dans les champs inclure, exclure et personnalisé (effet sur `[config]`, l.468-470). Le pool Tout Unicode est reconstruit et dédupliqué à chaque fois.
17. Portail de configuration couplé au DOM par l'id `config-panel-portal`, avec un retry à 50ms (l.777-790).
18. Presse-papiers jamais vidé, sans contournement en contexte non sécurisé. Historique en `sessionStorage` en clair.
19. Les ids de statistiques changent avec la langue (`stat-${label.toLowerCase()}`, PasswordStats l.171), ce qui fragilise d'éventuels tests.
20. Textes faux : version 1.0.1 dans About, « plus de 60 langues » (about_desc), tooltip ASCII « U+0000-00FF ».

**Code mort et dépendances inutiles** :
- **`framer-motion` n'est importé nulle part** : toutes les animations sont en CSS ou en styles inline.
- **`wrangler2@1.0.0`** est un paquet tiers sans rapport avec Cloudflare. Ses dépendances déclarent `"@upstash/redis": "../../dist"` (bun.lock:581), ce qui en fait un **risque de chaîne d'approvisionnement**. Le paquet `wrangler` expose déjà lui-même un binaire `wrangler2` (bun.lock:579).
- Symboles inutilisés : `PRESETS` et `_range` (passwordGen.js:12, 39-47), `HelpShowcase` et `Showcase.css`, `ScrambleText` (utilisé), icônes importées mais inutilisées (`RefreshCw`, etc.).
- Commentaires parasites issus d'outils (GeneratorPanel l.318-320).
- Référence à `.agent/agents.md` (index.css:14), fichier supprimé.

---

## 7. Tests, lint, CI, déploiement

- **Aucun test** : pas de fichier de test, pas de vitest ou playwright, pas de script `test`.
- Lint : ESLint 10 (`bun run lint`). Je ne l'ai pas exécuté.
- **Pas de `.github/`**, donc pas de CI.
- Déploiement : Cloudflare Pages depuis `dist/` (`wrangler.toml`), sans script `deploy`. Je suppose un `wrangler pages deploy` manuel ou un dépôt Git branché à Pages ; ce n'est pas vérifiable.
- Domaine : **unknownsecret.pages.dev** (README:5).

---

## 8. Historique

Les 30 derniers commits, du plus récent au plus ancien :
1c6a2d4 fix: crash when checkbox is unselected · 52dfc5e style: made the ascii inclusion explicit · a0d4c3b style: some descriptions on options · 9d72aab style: regroup stats and password with a background · df5adb2 style: UX of compatibility check · e243866 style: no description options improvement · 8412dbf 1.0.2 · 72af349 feat: multilingualism · 527fa1d feat: added a menu · 484f59a style: UI/UX charset + stats (error display) · 4618202 chore: update packages · 841b79e 1.0.1 · f681406 feat: bcrypt warning improved · 710f3ef chore: preset text centered; charset moved next to checkbox, ascii & alphanums merged, apples for proportions, expand by default · b3c53ce 1.0.0 · c280406 fix: all lint errors · 9a9f417 docs: README · cd9d39e ci: single file build on demand · ec81889 chore: gitignore · 2acc613 refactor: removed useless files · fc3a7ee refact: dropped npm for bun · a32697e feat: config icon + length moved into configuration · c1fbb5f chore: translated remaining french text to english · 9c3a385 feat: default preset update · ffb33f4 style: compat alert position · 0a4afd7 fix: auto select checkbox when ≥ ascii preset · a4f8a7e chore: Wrangler update · 0672a7d feat: panel fusion V1 · 24e6af1 fix: generation UI, lags · 5d95f16 fix: zxcvbn improve.

Le dernier commit date du 2026-03-23 et le premier du 2026-02-01. Le travail récent porte sur l'i18n, le menu et l'ergonomie des jeux de caractères et de la compatibilité.

**Idées en attente** :
- Aucun TODO ou FIXME dans le code.
- Section Licence commentée dans le README (l.47-49).
- « About » désactivé, en attente.
- Showcase à garder « pour référence ».
- `_range` « reserved for future use ».
- `CLAUDE.md`, `GEMINI.md`, `artifact/` et `history/` sont dans le `.gitignore`. D'anciens documents (`TECH_STACK.md`, `history/prompt_projet.md`, `UI_STYLE_GUIDE.md`, `.agent/agents.md`) ont été supprimés au commit 07a416c ; on peut les relire avec `git show 07a416c^:<chemin>`.

---

## Ce que je n'ai pas pu vérifier

- Aucun build, lint ni exécution. Le rendu réel (couleurs effectives, absence d'inline du worker en mode `single`) est déduit de la lecture.
- Les tailles de jeux viennent de mon calcul Python à partir de la denylist ; le navigateur peut différer légèrement, notamment pour la déduplication.
- Je n'ai pas pu vérifier, faute de `node_modules`, que `lucide-react` 0.577 exporte encore l'icône `Github`.
