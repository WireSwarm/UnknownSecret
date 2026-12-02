<!-- Repro des deux bugs connus, faite le 2026-12-02 sur origin/main (1c6a2d4). Chromium 149 et Firefox 151 installés et utilisés (aucune limite d'outillage). Aucun code de l'outil n'a été modifié. -->

# Repro des deux bugs connus (outil d'origine)

Firefox 151 a pu être installé sans sudo (`bunx playwright install firefox`) : tout est testé dans les deux moteurs. Seule limite : Linux sans tête uniquement, aucun test sous Windows ni macOS, aucun test avec une souris et une carte graphique réelles (voir « Ce que je n'ai pas pu confirmer »).

## Bug 1 : mode inspection de caractères

Symptôme d'Arnaud : « les caractères qui bougeaient de droite à gauche étaient superposés par ces mêmes caractères qui ne bougeaient pas, il y a des trous, d'autres apparaissent hors champ ».

### Étapes exactes
1. Ouvrir `http://10.160.1.100:5186` en FR, 1440 de large.
2. Choisir le jeu « Tout Unicode » (ou « Avec Emojis »), puis régler la longueur à 160 (clic sur la longueur, saisir 160, Entrée ; le max passe de 128 à 300 en cliquant sur `/ 128`). Le mode octets est quitté par cette édition.
3. Cliquer sur la loupe (« Inspecter les caractères ») : le mot de passe devient visible et chaque caractère un `span`.
4. Amener la souris à 10-14 px du bord DROIT de la zone de texte (zone de 60 px où le défilement se déclenche), la laisser plusieurs secondes : le texte défile de droite à gauche. Puis amener la souris à 10-14 px du bord GAUCHE : il défile dans l'autre sens.
5. Variantes : jeu ASCII (le défaut), Emojis, Tout Unicode ; Chromium et Firefox ; largeur de fenêtre sous 1100 px.

Les mesures du défileur (largeur visible 557 px à 1440) : ASCII 160 caractères, `scrollWidth` 2 280 ; Emojis 3 151 ; Tout Unicode 3 431.

### Captures et vidéos (dans `captures/`)
- `bug1-<moteur>-<jeu>-bord-<droite|gauche>.png` : 12 captures (2 moteurs, 3 jeux, 2 bords) après 2.5 s de défilement.
- `bug1-firefox-defilement-avec-couche-parent-doublon.png` et `bug1-firefox-defilement-sans-couche-parent-net.png` : la PREUVE du doublon sous Firefox (voir cause A). Même état de défilement ; sur la seconde, on a seulement retiré le fond de l'élément parent (`style.background='none'` posé en direct) : les glyphes redeviennent nets, sans la seconde couche décalée.
- `bug1-largeur-390-...png`, `bug1-largeur-768-...png`, `bug1-largeur-1099-...png` : le champ d'inspection sous 1100 px (cause C).
- `bug1-video-chromium-inspection-defilement-bords.webm` et `bug1-video-firefox-inspection-defilement-bords.webm` : vidéos Playwright (`recordVideo`, 1280 x 720, environ 10 s) du défilement bord droit puis bord gauche avec Tout Unicode.
- `72-fr-390-inspection-bord-droit.png` : le même effet sur mobile.

### Ce que j'ai observé (chaque point est mesuré)

**Observation A : sous Firefox, chaque glyphe est peint deux fois, et la seconde couche est décalée pendant le défilement.** Firefox montre des glyphes épaissis et des doublons en retrait (par exemple un tiret « - » qui devient « ←— », un « + » doublé) dès que le texte défile ; ils redeviennent nets dès qu'on retire le fond du parent. À l'arrêt, les deux couches sont alignées (les deux rendent le même texte au même endroit : j'ai isolé « parent seul » et « spans seuls », les deux dessinent tous les glyphes), ce qui explique que le défaut ne se voit qu'en mouvement. C'est le « mêmes caractères qui ne bougent pas » sous Firefox, à la nuance près que la couche parent suit en retard plutôt que d'être totalement immobile.
- Sous Chromium, la couche parent ne dessine RIEN (test « spans masqués » : champ vide ; test « parent seul » : champ vide). Je n'ai donc PAS reproduit de doublon statique sous Chromium. À signaler honnêtement : si Arnaud l'a vu sous Chromium, c'est sur une machine ou un pilote que je ne reproduis pas (rendu GPU réel, Windows).

**Observation B : le caractère survolé grossit de x2.5 et recouvre ses voisins, puis est rogné.** Mesure sous Chromium et Firefox : le `span` survolé passe de 14 x 27 px à environ 35 x 68 px (ASCII) ou 58 x 70 px (CJK), avec `top` -20 px et `bottom` +20 px par rapport à la zone de texte, qui fait 27 px de haut (43 px avec des polices de repli) et coupe tout ce qui dépasse (`overflow: hidden`). On voit donc un énorme glyphe tronqué en haut ou en bas, posé PAR-DESSUS les caractères voisins (`z-index: 100` au survol). Quand la souris reste près du bord, le caractère sous le pointeur change toutes les quelques images, le glyphe grossi saute d'un caractère à l'autre.

**Observation C : sous 1100 px de large, la colonne s'élargit et le défilement automatique ne fait plus rien (d'où « hors champ »).** Mesures (Chromium et Firefox identiques) :

| Largeur de fenêtre | Carte du mot de passe | Zone de texte (`scroller`) | `scrollWidth` de la page |
|---|---|---|---|
| 390 | 2 571 px | 2 319 px (= `scrollWidth`, rien à défiler) | 2 591 |
| 768 | 2 621 px | 2 369 px | 2 644 |
| 1 099 | 2 528 px | 2 276 px | 2 555 |
| 1 100 | 648 px | 396 px (`scrollWidth` 2 283, défile normalement) | 1 100 |

Le texte (160 caractères, `nowrap`) sort donc de l'écran vers la droite, la zone de 60 px de bord droit est à des milliers de pixels hors écran, et les boutons loupe, œil et dé sont repoussés à plus de 2 400 px. Le corps a `overflow-x: hidden` mais pas la racine `html` (`visible`) : la fenêtre elle-même défile horizontalement.

**Observation D : les « trous ».** Chaque `span` a `min-width: 0.6em` (12 px) et `padding: 0 1px`, mais la largeur réelle dépend du glyphe : la police du champ est proportionnelle (Noto Sans en tête de pile), pas à chasse fixe, et les caractères CJK, symboles et emojis tombent sur des polices de repli de largeur très différente. Les caractères invisibles ou de largeur nulle de « Tout Unicode » (l'inventaire §6 point 9 : U+200B, U+00AD, marques combinantes) donnent un `span` vide de 12 px : un trou. Les caractères sans glyphe donnent un carré « tofu ». Les emojis font monter la hauteur du champ de 27 à 43 px.

### CAUSE lue dans le code

Fichier `src/components/generator/GeneratorPanel.jsx` :

1. **Deux couches de texte « radiant » empilées, l'une dans l'autre (lignes 906 et 927, CSS `src/index.css:628-636`).** L'élément parent (l.906, classe `input-field ... radiant-text`) ET chaque `span` (l.927, classe `char-inspect-item radiant-text`) portent `.radiant-text` : `background: linear-gradient(...)`, `background-clip: text`, `-webkit-text-fill-color: transparent` et `animation: radiant 3s linear infinite`. Le `background-clip: text` d'un parent peint son propre dégradé dans la forme de TOUT le texte de ses descendants. Le texte est donc dessiné une fois par le parent (dégradé unique sur la largeur du champ, fixe par rapport au champ, animé en continu par une animation `background-position` qui se repeint à chaque image) et une fois par chaque `span` (son propre dégradé). Le défilement se fait en changeant `scrollLeft` du `div` intérieur (l.191-215) : les `span` bougent avec le contenu, mais la couche du parent est repeinte à sa propre cadence, d'où le doublon décalé sous Firefox (observation A).
2. **L'élément qui reste fixe sous les `span`** est ce parent `div.input-field.radiant-text` (l.906-914) : il n'est pas dans le défileur, il ne bouge pas, et il porte `background: ... ; background-clip: text` de `.radiant-text`, qui écrase le `background: rgba(0,0,0,0.4)` de `.input-field` (l'ordre des règles dans index.css fait gagner `.radiant-text`, ligne 628, sur `.input-field`, ligne 608).
3. **Pourquoi des trous** : `display: inline-flex; min-width: 0.6em; padding: 0 1px` (index.css:927-939) sur des glyphes de largeurs hétérogènes, police proportionnelle, caractères invisibles et sans glyphe (observation D). Rien ne force une largeur de cellule constante.
4. **Pourquoi du hors champ** : (a) le défileur a `width: 100%; overflow: hidden; white-space: nowrap` (l.916-922) mais il vit dans un flex (`.input-field` en `display: flex`) lui-même dans une grille `grid-template-columns: 1fr` sous 1100 px (`src/App.css:54`, alors que `minmax(0, ...)` n'est posé qu'à partir de 1100 px, l.305) : la colonne prend la largeur du texte et l'écran est dépassé (observation C) ; (b) l'agrandissement au survol est un `transform: scale(2.5)` (index.css:941-945), qui ne change pas la mise en page : le glyphe grossi déborde sur ses voisins et est rogné verticalement par `overflow: hidden` (observation B) ; (c) le curseur suiveur est un portail `position: fixed` hors du champ (l.948-974), positionné avec `translate(pX + 12, pY - 12)` (l.188), sans aucun rapport avec la zone de défilement.
5. **Défilement automatique** (l.183-227) : boucle `requestAnimationFrame` qui lit `getBoundingClientRect()` du défileur à chaque image et ajoute `MAX_SPEED * intensité` (6 px max par image) à `scrollLeft` quand la souris est dans les 60 px d'un bord et à ± 20 px de la hauteur de la zone ; il ne tient pas compte du `transform` des `span` ni de la largeur réelle visible (la zone de 60 px est mesurée sur le défileur, pas sur la fenêtre). En l'absence de débordement (observation C), `scrollLeft` ne peut rien faire.

### Ce que je n'ai pas pu confirmer
- Le doublon « statique » sous Chromium (observation A) : non reproduit ici, rendu logiciel sans GPU. À faire valider par Arnaud : sa description (« les mêmes caractères qui ne bougeaient pas ») correspond au doublon Firefox ; s'il l'a vu sous Chromium, il faudra sa version, son OS et idéalement une vidéo d'écran.
- La vitesse de défilement : mesurée à environ 60 à 75 px par seconde en sans-tête (la boucle `requestAnimationFrame` y est ralentie), pas aux 360 px par seconde théoriques (6 px x 60 images).

## Bug 2 : points du mot de passe masqué plus gros sous Firefox

### Résultat en une phrase
**Non reproduit sous Linux** : Chromium 149 et Firefox 151 dessinent le même point (5 x 5.5 px, pas de 9 px) dans le champ masqué. La cause probable est ailleurs, côté glyphe de masquage et police de l'OS d'Arnaud ; ce qui est mesuré ci-dessous permet de la tester.

### Mesures (même page, même taille, 50 caractères, `type=password`)
Champ `#main-password-input` à 1440 de large, 1 capture à échelle d'appareil x4, animation du texte en pause, seuil de luminosité pour détecter les points. `captures/bug2-<moteur>-champ-masque-4x.png` (champ), `...-contexte.png`, `...-1440.png`.

| Mesure | Chromium 149 | Firefox 151 |
|---|---|---|
| `font-family` calculée | `"Noto Sans", "Noto Sans Math", "Noto Sans Symbols", "Noto Sans Symbols 2", "Fira Code", "Roboto Mono", "Segoe UI Emoji", "Segoe UI Symbol", "Apple Color Emoji", "Noto Color Emoji", monospace` | identique |
| `font-size` | 20px | 20px |
| `font-weight` | 800 (gras synthétique, seule la graisse 400 est chargée) | 800 (idem) |
| `letter-spacing` | 1px | 1px |
| `-webkit-text-security` calculé | `disc` | `none` |
| Point (largeur x hauteur) | 5.0 x 5.5 px | 4.75 à 5.0 x 5.5 px |
| Pas entre deux points | 9.00 px | 8.93 px |
| 50 points, étendue totale | 446.0 px | 442.75 px |
| Champ (largeur x hauteur) | 759.2 x 67.4 px | 759.2 x 67.4 px |
| `measureText('•')` (canvas, même pile) | 8 px | 7.93 px |
| `measureText('●')` U+25CF | 20 px | 20.4 px |
| Texte ordinaire `•` x20 (span) | point 5.0 x 5.5, pas 9.0 | point 4.75 x 5.5, pas 8.93 |
| Texte ordinaire `●` x20 (span) | point 15.25 x 15.25, pas 18.0 | point 15.0 x 15.0, pas 18.17 |

Le masque des deux moteurs a exactement les dimensions de la puce U+2022 en texte ordinaire (5 x 5.5 px).

### Les 16 puces de l'historique et les puces du scramble
- **Historique** (`captures/bug2-<moteur>-historique-puces.png`) : ce sont 16 caractères `•` littéraux dans un `span` en texte ordinaire (HistoryPanel.jsx:171), `font-size` 16 px, graisse 400, `letter-spacing` normal. Mesure : point 3.5 x 4 px, pas 6.0 px dans les deux moteurs. Aucune différence entre Chromium et Firefox.
- **Scramble** (`captures/bug2-<moteur>-scramble-puces-4x.png`) : le champ reste un `type=password` dont la valeur est une chaîne de `•` (GeneratorPanel.jsx:295) ; le moteur les masque donc à nouveau avec son propre glyphe de masquage. Mesure : même point que le champ masqué (environ 5 x 5.5 px, pas 8.9 px), dans les deux moteurs. Le dernier point est rogné par le champ (padding droit de 11 rem).

### Piste testée : les polices Google indisponibles
Avec `fonts.googleapis.com` et `fonts.gstatic.com` bloqués (réseau d'entreprise, bloqueur, hors ligne), la pile retombe sur `monospace`, et les deux moteurs divergent :

| Polices Google bloquées | Chromium | Firefox |
|---|---|---|
| Point | 5.5 x 5.25 px | 4.0 x 4.75 px |
| Pas entre deux points | 8.0 px | 11.4 px |

(captures `bug2-<moteur>-champ-masque-sans-polices-google-4x.png`). Ici c'est Chromium qui a les plus gros points ; les points de Firefox sont plus petits et plus espacés (la police `monospace` résolue diffère d'un moteur à l'autre, et la graisse 800 est synthétisée différemment).

### Cause probable (hypothèse, non confirmée)
Le champ masqué n'affiche pas un caractère choisi par l'application : c'est le glyphe de masquage que chaque moteur décide, dans la police résolue par la pile ci-dessus. Les trois facteurs qui peuvent rendre les points plus gros chez Arnaud sont :
1. **Le caractère de masquage de Firefox sur son OS.** Avec cette pile, U+25CF (●) mesure 15 px contre 5 px pour U+2022 (•), soit 3 fois plus gros. Si le Firefox d'Arnaud masque avec ● (ce qui varie selon l'OS et la version : dans le Firefox 151 que j'ai testé, le masque est une puce de 5 px, et le binaire ne contient pas de préférence `editor.password.mask`), c'est exactement l'écart « plus gros ».
2. **La police de repli** : si Noto Sans n'est pas servie (bloqueur, `.pages.dev` hors ligne), le glyphe vient de `monospace` ou de `Segoe UI`, de taille propre (tableau ci-dessus).
3. **La graisse 800 sur une police 400** : gras synthétique différent selon le moteur (Firefox applique en plus `font-synthesis: position`).

Aucun de ces points ne se corrige proprement en CSS sur un `type=password` : pour garantir la même taille partout, il faudra que la refonte dessine elle-même les points (texte `•` répété dans un élément avec sa police et sa taille fixées), au lieu de laisser le moteur masquer. À valider avec Arnaud : son OS et sa version de Firefox (les pistes 1 et 2 se testent en 30 secondes sur sa machine).

### Ce que je n'ai pas pu confirmer
- Le bug lui-même (points plus gros sous Firefox) : non reproduit sous Linux. Il faudrait un Firefox sous Windows ou macOS, ou la version exacte d'Arnaud.
- La valeur par défaut du caractère de masquage de Firefox sous Windows (mon souvenir est ●, non vérifié : aucune machine Windows ici).
