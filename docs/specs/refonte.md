# Spec : refonte de UnknownSecret

Écrite le 2026-12-02 après la salve. Mémoire du chantier : `docs/CHANTIER.md`. Inventaire de parité : `docs/specs/parite/inventaire.md` (noté « inv. » ci-dessous), captures et écarts constatés à l'exécution : `docs/specs/parite/captures.md`, repro des deux bugs : `docs/specs/parite/bugs.md`.

## 0. Règle d'or

« Toutes les features ont été minutieusement pensées et très bien réfléchies. » La référence est `origin/main` (`1c6a2d4`, v1.0.2), conservée dans `legacy/` comme oracle jusqu'au 2026-12-02 (retiré ensuite, sorties figées dans `src/core/__fixtures__/`). On change la forme, jamais le contenu. Un comportement qui surprend est reproduit, et la question est posée (section 11). Ne sont corrigés que les points de la section 8, tous décidés par Arnaud.

## 1. Décisions

### 1.1 Catalogue visuel

Arbitré par Arnaud le 2026-12-02 : **`A1 B1 C1 D1 E1`, tout comme l'origine**. « Fais tout le catalogue comme l'origine, essaie de ne rien modifier à part les couleurs et le menu et le logo. » Donc : accent bleu système et tokens du socle en clair et en sombre (A1), deux colonnes avec onglets Configuration et Historique à droite (B1), mot de passe sur une ligne dans le champ en capsule avec ses trois boutons et le grand bouton Copier dessous (C1), jeux de caractères en capsules du plus grand au plus petit (D1), jauge sans repère ajouté (E1). Au-delà des cinq axes, la consigne vaut pour tout : formes, tailles, placements, animations et textes de l'origine sont reproduits au plus près, les captures et le CSS de `legacy/` font foi. Seuls changent les couleurs, le menu (en-tête de la coquille) et le logo.

### 1.2 Réponses à la salve (résumé, le détail est dans `docs/CHANTIER.md`)

- Nom « UnknownSecret », adresse `/secret/`. **Raccourci ERP : `g s` est pris par `/stock`** (`apps/web/src/lib/raccourcis.ts`). Défaut proposé : `g u` (libre). Voir question Q1.
- Logo fourni : `docs/marque/logo-unknownsecret.svg` (empreinte, dégradé `#D0672F` vers `#C83756`). Il remplace le bouclier et le titre en dégradé indigo vers cyan.
- Clair et sombre. Le sombre reste au plus près de l'origine. Les couleurs porteuses de sens gardent leur teinte dans les deux thèmes (section 4).
- Polices embarquées, choisies pour la couverture Unicode (section 3.7). Aucune requête vers Google.
- Clic d'inspection vers compart.com conservé, avec `noopener`. Lien GitHub conservé. Rien d'autre ne sort du navigateur.
- unknownsecret.pages.dev et `main` intouchés. `wrangler.toml` et `wrangler` restent pour ne pas casser le déploiement d'origine.
- Build `single` conservé (un `index.html` autonome).
- `<meta name="darkreader-lock">` gardé : il évite que Dark Reader repeigne les couleurs porteuses de sens.
- `wrangler2` et `framer-motion` retirés.

## 2. Tableau de parité

Chaque ligne existe dans la refonte. « = » : identique. « forme » : même fonction, forme du socle. « corrigé » : section 8.

| # | Fonction d'origine (inv.) | Refonte |
|---|---|---|
| P1 | En-tête : logo, titre, sous-titre FR et EN (§2.1) | forme : nouveau logo ; sous-titre passé par les traductions |
| P2 | En-tête flottant en continu (`animate-float` 6 s) | Q2 (défaut : gardé sur la marque, coupé par `prefers-reduced-motion`) |
| P3 | Menu : langue FR et EN, lien Code source, À propos désactivé (§2.1) | forme : langue et thème dans l'en-tête et la palette ; lien Code source gardé ; À propos : Q3 |
| P4 | Colonne de droite à onglets Configuration et Historique, pastille du nombre d'entrées, les deux contenus restent montés (§2.2) | forme (catalogue B) ; pastille gardée ; état des deux panneaux conservé au changement d'onglet |
| P5 | Champ mot de passe en lecture seule, masqué par défaut, clic = copie (§2.3) | = ; masquage corrigé pour Firefox (B2) |
| P6 | Texte « radiant » animé du mot de passe | = (animation porteuse d'identité, coupée par `prefers-reduced-motion`) |
| P7 | Boutons loupe (inspecter), œil, dé (régénérer) | forme : pictogrammes maison |
| P8 | Mode inspection : un caractère = une cible, x2.5 au survol, curseur suiveur, défilement aux bords, infobulle `U+XXXX`, clic vers compart.com puis sortie, espaces insécables | réécrit (B1, carte blanche), à fonctions égales ; infobulle traduite |
| P9 | Bouton statistiques (fermées par défaut) | = |
| P10 | Bouton Copier, vert « Copié ! » 2 s ; 1re copie d'un mot de passe = ajout à l'historique, pas les suivantes | = ; copie par `copyText` avec repli hors contexte sécurisé |
| P11 | Scramble pendant le glisser du curseur (texte aléatoire si visible, puces sinon, pulsation) | = ; la pulsation (`animate-pulse` non définie à l'origine) : voir captures, Q4 |
| P12 | Jauge d'entropie : 8 paliers, libellés, couleurs, halo, barre noire à rayures or (§2.4) | = (section 4.1) |
| P13 | Géométrie de la barre : remplissage par palier, débordement volontaire au-delà de 100 bits, piste à 0.3 | = (proportions identiques, exprimées en tokens) |
| P14 | Ligne Taille (utf-8), clic = saisie et bascule en mode octets | = |
| P15 | Combinaisons en notation scientifique `en-US` 3 chiffres ; Entropie en bits, « (PQ) » | = |
| P16 | Statistiques ligne 1 : Minuscules, Majuscules, Chiffres, Emojis, Symboles (tout le reste) ; emojis comptés seulement si jeu ≥ emojis | = |
| P17 | Carte Bcrypt (verte ≤ 72 octets, jaune au-delà), panneau bleu, panneau jaune et bouton « Limiter à 72 octets » | = |
| P18 | Carte Compatibilité (verte si jeu ≤ ASCII étendu ou standard désactivé), panneau, bouton « Aller à la vérification » qui ouvre la carte et y défile | = |
| P19 | Section zxcvbn : 4 scénarios et leurs aides, mise en forme des durées, PQ = racine, texte brouillé pendant le calcul, bloc « Algorithme », avertissement en rouge | = ; avertissement toujours en anglais brut (zxcvbn), Q5 |
| P20 | Raccourci zxcvbn : ≥ 40 caractères ou estimation > 130 bits = résultat fixe 1e25 s, sans calcul | = (inv. §6.10, reproduit) |
| P21 | Worker zxcvbn, anti-rebond 600 ms | = ; en build `single` le worker doit marcher (repli sur le fil principal si le Worker est refusé) |
| P22 | Entrées échelonnées des cartes (`spectacularEntrance`) | = |
| P23 | Préréglages personnalisés : importer (fichier ou glisser-déposer sur toute la page avec surcouche), exporter (`unknown_secret_presets.json`, `[{name, activeSet, configDiff}]`), effacer à triple confirmation (3 s), sauvegarder | = ; formats d'import et d'export identiques au caractère près |
| P24 | Pastilles : agrandissement au survol, active avec barre lumineuse et zoom 1.05 ; Shift maintenu = surcouche de suppression et indication | = ; en plus, suppression accessible au clavier et au tactile (ajout, rien de retiré) |
| P25 | Import en conflit : modale « Préréglages en double », Écraser ou Ignorer ; JSON invalide = alerte | forme : `<dialog>` du socle ; JSON invalide = toast d'erreur |
| P26 | Préréglages par défaut Basic, Extended, Full ; détection automatique du préréglage actif | = ; détection par comparaison de valeurs et non par `JSON.stringify` (même résultat, Q6 pour le premier lancement) |
| P27 | Carte Vérification Unicode en 3 étapes, repliée, avertissement, dés, copies, conclusion verte (§2.7) | = ; mot de passe de test tiré par `crypto` (C2) |
| P28 | Configuration : en-tête et Réinitialiser | = |
| P29 | Longueur `valeur / max` éditables au clic, règles (max relevé, longueur réduite, sortie du mode octets, minimum 4), `~N (longueur réelle)` | = |
| P30 | Curseur : bornes, génération au relâchement seulement | = ; au clavier la génération part au relâchement de la touche (inv. §6.11 : le scramble pouvait rester bloqué, Q7) |
| P31 | Groupe ASCII : 5 cases et leurs comptes, estompées en violet avec « Inclus dans <jeu> », 5 cases cochées = jeu `ascii` | = ; cases atteignables au clavier |
| P32 | Jeux emboîtés du plus grand au plus petit, pomme et pourcentage de « Tout Unicode », tooltip, états actif, survolé, inclus, enfant ; recliquer désélectionne | = (catalogue D pour la forme) |
| P33 | Pommes à 5 stades, halo sur Tout Unicode | = (pictogrammes maison, mêmes stades) |
| P34 | Options : Longueur aléatoire (% éditable), Assurer la compatibilité | = |
| P35 | Avancé replié : Post-Quantique, Garantir ASCII (visible si Emojis ou Tout Unicode), jeu personnalisé (désactive le standard à la frappe), Inclure les standards, Augmenter prob. personnalisée, obligatoires, interdits | = ; interdits corrigés (C1) |
| P36 | Conflit obligatoires et interdits : champs rouges, « Supprimer le doublon », encadré jaune | = |
| P37 | HelpPopover sur chaque option (clic, fermeture 600 ms hors survol, `force-hover` de la carte) | = |
| P38 | Valeurs par défaut : premier lancement en mode octets 72 | = |
| P39 | Historique : entrées, tri favoris puis récents, clic = copie et toast, œil, favori, poubelle, renommer (Entrée, perte de focus, Échap), heure, 16 puces, œil global, Effacer avec confirmation qui garde les favoris, message vide | = ; confirmation en `<dialog>` du socle |
| P40 | `beforeunload` si des favoris existent | = |
| P41 | Persistance : `usr_gen_params`, `usr_gen_presets`, `app_language`, `sessionStorage.password_history` | section 6 |
| P42 | Langues FR et EN, défaut selon `navigator.language` | = ; toutes les chaînes codées en dur passent dans les traductions ; `<html lang>` suit |
| P43 | Raccourcis : Shift, Entrée, Échap | = ; plus ceux du socle (palette, aide `?`, thème), et régénérer et copier (ajouts) |
| P44 | Responsive : une colonne, puis deux à 1100 px | = (catalogue B) |
| P45 | Build `single` | = |
| P46 | `HelpShowcase` (code mort, en-tête « DO NOT DELETE ») | conservé dans le dépôt, hors build, jusqu'à réponse à Q8 |

## 3. Écrans

Un seul écran, comme à l'origine. La coquille (en-tête au logo, thème, langue, palette `Ctrl+K`, aide `?`, toasts) vient de MasqIP. Pas de rail interne : l'outil n'a qu'une vue.

### 3.1 Carte de sortie
Champ, trois boutons, jauge, lignes de détail, bouton statistiques, bouton Copier. Les statistiques et le mot de passe partagent un fond commun (commit `9d72aab`).

### 3.2 Mode inspection (réécrit, B1)
Mise en œuvre libre, fonctions de P8 exigées. Principe retenu : en inspection, le champ `<input>` n'est PAS rendu sous la bande de caractères (c'est la superposition du bug) ; une seule bande défilable (`overflow-x: auto`, barre masquée) contient un élément par point de code (jamais par unité UTF-16, sinon les emojis sont coupés), l'agrandissement au survol est un `transform: scale` qui ne change pas la mise en page (donc ni trous ni saut), la bande a une marge interne qui laisse la place au caractère agrandi (rien n'est rogné par le bord), et le défilement aux bords agit sur `scrollLeft` de la bande seule. Au clavier : flèches pour passer d'un caractère à l'autre, Entrée ouvre compart.com, Échap sort. Grappes : un caractère combinant reste une cible à part (c'est un point de code inspectable), affiché sur un cercle pointillé.

### 3.3 Statistiques et sécurité
Lignes 1 et 2, panneaux, section zxcvbn.

### 3.4 Préréglages
Personnalisés puis par défaut.

### 3.5 Vérification Unicode

### 3.6 Configuration et Historique
Deux panneaux, tous deux montés. La configuration n'est plus un portail accroché à un id du DOM : c'est un composant lié au même magasin Zustand.

### 3.7 Polices
Rôle : afficher le plus de caractères possible. Embarquées en `woff2`, découpées par plages (`unicode-range`) pour que le navigateur ne charge que les plages utilisées par le mot de passe affiché. Familles d'origine : Noto Sans, Noto Sans Math, Noto Sans Symbols, Noto Sans Symbols 2. Le jeu Tout Unicode couvre tout le BMP : l'origine ne charge pas de police CJK ni d'emoji, elle s'en remet aux polices du système. Défaut : mêmes quatre familles embarquées (`@fontsource`), repli système ensuite, Inter pour l'interface. Élargir la couverture (cunéiforme et hiéroglyphes de la vérification Unicode, CJK, emoji) : Q9. En build `single`, les polices sont trop lourdes pour être incorporées : Q10.

## 4. Couleurs porteuses de sens

Toutes gardent leur teinte en clair et en sombre (tokens `--color-*` ajustés en luminance pour le contraste en clair, teinte inchangée).

### 4.1 Paliers d'entropie
`#EF4444` Très faible (< 20), `#F97316` Faible (20-40), `#FBBF24` Moyen (40-60), `#4FD8FF` Fort (60-100), `#10B981` Excellent (100-500, halo dès > 100), `#8b5cf6` Excessif (500-2000), `#D946EF` Paranoïaque (2000-15000), Démon Absolu (≥ 15000) : texte noir, halo or `#FFD700`, barre noire à rayures or animées. En thème clair, le Démon Absolu garde sa barre noire et or.

### 4.2 Cartes d'état
Vert `#34D399` / `#10B981` avec coche (actif), jaune `#FACC15` / `#EAB308` avec triangle (prudence), gris (neutre). Panneau Bcrypt bleu, panneaux d'alerte jaunes, conclusion Unicode verte, avertissement zxcvbn rouge, mention PQ bleue.

### 4.3 Jeux de caractères
Étiquette ASCII verte, badge « Inclus dans » violet `#a78bfa`, pommes à 5 stades, favoris jaunes, suppression rouge. Le violet indigo `--primary` de l'origine marquait le jeu actif : avec l'accent bleu système, le jeu actif prend l'accent (catalogue A).

### 4.4 Classes non définies à l'origine (inv. §6.15)
`text-green-500`, `text-amber-500`, `animate-pulse`, `bg-primary/10` : l'intention était une couleur ou une animation qui ne s'affichait pas. Défaut : l'intention est rétablie (statut « valide » vert, « (PQ) » ambre). Q4.

## 5. Cœur : `src/core/`

Sans React, sans DOM, testé par Vitest. L'aléa est injecté (`RandomInt = (maxExclusive: number) => number`) : la production passe `cryptoRandomInt`, les tests passent une source déterministe.

| Fichier | Contenu | Origine |
|---|---|---|
| `random.ts` | `cryptoRandomInt(max)` : `crypto.getRandomValues` sur `Uint32Array`, **tirage par rejet** (C3) ; `RandomInt` | `passwordGen.js:202` |
| `charsets.ts` | `CHAR_SETS`, `HIERARCHY`, denylist (recherche binaire), `buildCharset({ tokens, excludeChars })` qui rend un tableau de points de code dédupliqué, cache des grandes plages, `getCharsetSizes()` | `passwordGen.js:3-197` |
| `pool.ts` | `buildPool(config)` : jeu standard (sauf désactivé), jeu personnalisé filtré, pondération `k = max(1, ceil(P·S / (C·(1-P))))` avec `P = min(poids, 99) / 100`, exclusions appliquées à tout | `GeneratorPanel.jsx:384-425` |
| `generate.ts` | `generatePassword(params, rng)` : mode longueur (remplissage, caractères requis, positions uniques, longueur aléatoire, ratio ASCII), mode octets (requis d'abord, remplissage sous contrainte, Fisher-Yates) ; rend `{ password, entropy, combinations }` ; rend la main tous les 10 000 caractères | `passwordGen.js:222-431` |
| `entropy.ts` | Entropie `bitlength(N^L)` (BigInt) sous 50 000 caractères, `round(L·log2 N)` au-delà ; `strengthTier(bits, postQuantum)` ; géométrie de la barre ; notation scientifique | `passwordGen.js:317-327`, `EntropyMeter.jsx` |
| `stats.ts` | Comptes par classe, taille UTF-8, état Bcrypt (72), état Compatibilité | `PasswordStats.jsx`, `GeneratorPanel.jsx:1087` |
| `crack.ts` | Règle du raccourci zxcvbn (identique, en unités UTF-16 comme l'origine), racine PQ, mise en forme des durées (clés de traduction, pas de texte) | `PasswordStats.jsx:36-47, 576-591` |
| `config.ts` | Schéma Zod de la configuration, `DEFAULT_CONFIG`, conversions tokens et cases, règles longueur, max et mode octets, conflits obligatoires et interdits | `GeneratorPanel.jsx:78-99, 524-614` |
| `presets.ts` | Schéma Zod d'un préréglage et du fichier d'échange, `configDiff`, fusion d'import (doublons sans casse), préréglages par défaut, détection de l'actif | `GeneratorPanel.jsx:171-178, 642-701` |
| `unicode-check.ts` | Mot de passe de test : 10 caractères du même alphabet, suffixe parmi les 17, tirés par `rng` (C2) ; variantes U+FFFD et sans suffixe | `UnicodeChecker.jsx:33-47` |
| `history.ts` | Entrée, tri, effacement qui garde les favoris, renommage | `HistoryPanel.jsx`, `App.jsx` |
| `i18n/` | Dictionnaires FR et EN, repli EN puis clé, valeurs-fonctions | `translations.js` |

### 5.1 Tests de parité (contre `src/utils/passwordGen.js` d'origine, figé en fixtures)
- `buildCharset` : pour chaque jeu et chaque combinaison de cases, le tableau rendu est **identique élément par élément** à l'ancien (exclusions vides).
- Tailles des jeux : identiques (elles s'affichent dans les tooltips et les pourcentages).
- `generatePassword` avec la même source d'aléa injectée des deux côtés (l'ancien via un `window.crypto` simulé) : avant C1 et C3, sortie identique caractère par caractère ; ce test fixe la parité de structure (ordre des tirages), puis les trois corrections sont introduites une par une, chacune avec son test de repro.
- Entropie et combinaisons : identiques pour une grille de (N, L), y compris le seuil 50 000.
- Pondération : même `k` pour une grille de (P, S, C).
- Raccourci zxcvbn, durées, paliers, géométrie de barre, diff d'export, fusion d'import : mêmes sorties sur des jeux d'exemples tirés du code d'origine.
- Propriétés statistiques après C3 : uniformité (khi-deux) sur un pool de 57 457 éléments, présence garantie des classes, respect strict de la cible en octets.

## 6. État, URL, stockage

- Magasin Zustand unique (configuration, jeu actif, préréglages, historique, préférences).
- **Rien dans l'URL** : un générateur de mots de passe ne met ni réglage ni secret dans une adresse (historique du navigateur, journaux de proxy). C'est un écart voulu par rapport à MasqIP.
- Clés : `unknownsecret.params`, `unknownsecret.presets`, `unknownsecret.lang`, `unknownsecret.theme`, session `unknownsecret.history`. **Migration à la première lecture** depuis `usr_gen_params`, `usr_gen_presets`, `app_language`, `password_history` (lues si la nouvelle clé est absente, jamais supprimées) : un utilisateur de pages.dev retrouve ses préréglages le jour d'une bascule.
- Lecture validée par Zod avec repli sur les défauts champ par champ (même tolérance que la fusion `{ ...DEFAULT_CONFIG, ...saved }` d'origine).
- Historique en `sessionStorage`, en clair, comme l'origine. Le presse-papiers n'est pas vidé, comme l'origine.

## 7. Langue

FR par défaut si `navigator.language` commence par `fr`, sinon EN (règle d'origine, et non « FR par défaut » comme MasqIP : l'outil est public et bilingue). Interface au tutoiement en FR. Les noms des préréglages par défaut restent Basic, Extended, Full.

## 8. Corrections décidées par Arnaud (test de repro d'abord)

| # | Défaut | Correction |
|---|---|---|
| B1 | Mode inspection : caractères en mouvement recouverts par les mêmes caractères immobiles, trous, caractères hors champ | Réécriture (section 3.2), e2e de non-régression : pendant le défilement, aucun texte sous la bande, chaque caractère a une boîte unique et visible |
| B2 | Points du mot de passe masqué plus gros sous Firefox | Masquage rendu par nos soins (même glyphe et même police dans tous les moteurs) plutôt que par `type=password` ; e2e Chromium et Firefox qui compare la taille d'un point |
| C1 | Les caractères interdits ne s'appliquaient pas au jeu standard | Appliqués au jeu courant quel qu'il soit, et aux caractères injectés (une classe entièrement interdite n'injecte rien). Un caractère interdit n'apparaît jamais dans le mot de passe. Conséquence visible : le préréglage Full exclut désormais vraiment `\ < >`. Caractère à la fois obligatoire et interdit : Q11 |
| C2 | Mot de passe de test Unicode tiré par `Math.random` | `crypto.getRandomValues` |
| C3 | Biais de modulo de `% max` | Tirage par rejet |

`Math.random` reste pour le scramble et le texte brouillé (cosmétique). Les ids d'historique passent par `crypto.getRandomValues` (`crypto.randomUUID` manque hors contexte sécurisé).

## 9. Ce qui n'est pas repris, et pourquoi ce n'est pas une feature

- `wrangler2`, `framer-motion` (réponse 9). ESLint (remplacé par Biome). `lucide-react` (pictogrammes maison du socle).
- Les ~100 classes utilitaires écrites à la main dans `index.css` (remplacées par Tailwind 4 et les tokens).
- Favicon cassé (404) : remplacé par l'empreinte du logo.
- Symboles morts : `PRESETS`, `_range`, icônes importées sans usage, commentaires d'outils.

## 10. Lots

| Lot | Contenu | Branche |
|---|---|---|
| M0 | Socle, `legacy/`, `CLAUDE.md`, vérifications vertes, page vide au logo | `feat/m0-socle` |
| M1a | `random`, `charsets`, `pool`, `generate`, `entropy` + parité + C1, C3 | `feat/m1a-generation` |
| M1b | `config`, `presets`, `stats`, `crack`, `unicode-check` (C2), `history`, `i18n` + parité | `feat/m1b-etat` |
| M2a | Coquille : en-tête au logo (empreinte extraite), thème, langue, palette, aide, toasts, `copyText`, magasin et stockage avec migration, polices | `feat/m2a-coquille` |
| M2b | Carte de sortie, jauge, inspection (B1), masquage (B2), scramble | `feat/m2b-sortie` |
| M2c | Configuration complète | `feat/m2c-configuration` |
| M2d | Statistiques, Bcrypt, Compatibilité, zxcvbn (Worker), Vérification Unicode | `feat/m2d-securite` |
| M2e | Préréglages (import, export, glisser-déposer, doublons), Historique | `feat/m2e-prereglages-historique` |
| M2f | Passe de parité visuelle contre les captures, responsive, `single`, retrait de `legacy/` | `feat/m2f-parite` |
| M3 | Image `ghcr.io/wireswarm/unknownsecret`, smoke, conteneur de dev | `feat/m3-image` |
| M4 | ERP : spec, Caddy `/secret/`, compose, rail, palette, raccourci, tests ops, docs | worktree `asap-erp` |

M1a et M1b en parallèle après M0. M2a dès M0. M2b à M2e en parallèle après M1 et M2a, et après l'arbitrage du catalogue.

## 11. Questions à Arnaud (un défaut par question, le chantier avance avec les défauts)

- **Q1. Raccourci ERP.** `g s` est pris par le stock. Défaut : `g u`.
- **Q2. En-tête flottant.** Défaut : le flottement reste sur le logo, coupé si le système demande moins d'animations.
- **Q3. « À propos ».** Désactivé à l'origine, avec une modale prête (version, stack). Défaut : réactivé, avec la version lue dans `package.json`.
- **Q4. Intentions jamais affichées** (classes non définies : pulsation du scramble, vert « valide », ambre « (PQ) », adaptations `md:`). Défaut : rétablies.
- **Q5. Avertissement zxcvbn en anglais.** Défaut : laissé tel quel (zxcvbn ne traduit pas).
- **Q6. Premier lancement** : la configuration est celle d'« Extended » mais la pastille n'est pas allumée (`activeSet` vide). Défaut : comme l'origine.
- **Q7. Curseur au clavier** : à l'origine le scramble reste affiché sans génération. Défaut : la génération part au relâchement de la touche.
- **Q8. `HelpShowcase`** (code mort marqué « DO NOT DELETE »). Défaut : archivé dans `docs/archive/`, hors build.
- **Q9. Couverture des polices.** Défaut : les quatre Noto d'origine, embarquées. Option : ajouter Noto Sans Cuneiform et Egyptian Hieroglyphs (suffixes de la vérification Unicode) et un emoji couleur, au prix de plusieurs Mo.
- **Q10. Build `single` et polices.** Défaut : le fichier unique s'en remet aux polices du système (plus de requête Google, donc moins de couverture qu'à l'origine en ligne, mais identique à l'origine hors ligne).
- **Q11. Caractère à la fois obligatoire et interdit.** L'interface signale le conflit. Défaut : l'interdit gagne dans le mot de passe produit (« jamais »), le conflit reste affiché.
- **Q12. Caractères obligatoires et pool.** L'appel d'origine passait aussi `include` à `buildCharset` sous un mauvais nom : les obligatoires sont injectés mais n'entrent pas dans le pool de tirage. Défaut : comme l'origine (injectés seulement).
- **Q13. Numéro de chantier ERP** : à attribuer.
