<!-- Captures de l'outil d'origine faites le 2026-12-02 sur origin/main (1c6a2d4), worktree ~/UnknownSecret-wt/origine, serveur de dev Vite sur le port 5186. Chromium 149 et Firefox 151 (Playwright 1.61.1), Linux. Aucun code de l'outil n'a été modifié. -->

# Captures de l'outil d'origine et écarts avec l'inventaire

Tout est dans `captures/` (110 fichiers, 22 Mo). Les scripts Playwright sont HORS dépôt, dans `~/UnknownSecret-wt/captures-outillage/` (`lib.mjs` puis `a1.mjs` à `a9.mjs`, `bug1*.mjs`, `bug2*.mjs`, `fonts.mjs`, `single*.mjs`, `cls.mjs`), rejouables tant que le worktree `~/UnknownSecret-wt/origine` tourne sur `http://10.160.1.100:5186`.

Conditions de prise de vue :
- Chromium 149 et Firefox 151 sans tête, Linux, largeurs 1440 (FR, quelques EN) et 390 (mobile). Thème sombre seul (c'est le seul qui existe).
- Origine `http://10.160.1.100:5186` (contexte NON sécurisé, celui d'Arnaud) sauf les captures où le presse-papiers sert : `http://localhost:5186`, indiquées ci-dessous.
- Les infobulles `title` natives n'apparaissent PAS dans une capture d'écran : leur texte est lu dans le DOM et recopié plus bas.
- Les captures « carte » sont des recadrages de `#password-output-card`, `#right-panel-card` ou `#presets-glass-card` ; les autres sont la page entière (le dégradé de fond s'arrête à la hauteur de la fenêtre : au-delà, la page est unie, c'est le comportement d'origine).

## 1. Index des captures

### Carte du mot de passe (FR, 1440)
| Fichier | État | À lire |
|---|---|---|
| `01-fr-1440-premier-lancement.png` | Premier lancement, page entière | Mot de passe masqué par 72 puces, « Excellent », « Taille (utf-8) : 72 octets », 474 bits, aucun préréglage en surbrillance, statistiques fermées, Bcrypt et Compatibilité vertes |
| `02-fr-1440-mot-de-passe-visible.png` | Mot de passe visible | Œil barré, texte en dégradé animé |
| `03-fr-1440-inspection-repos.png` | Inspection, au repos | Caractères espacés, loupe en surbrillance, 72 `span` dont le texte dépasse le champ |
| `04-fr-1440-inspection-survol-caractere.png` | Inspection, survol d'un caractère | Le « w » grossi (x2.5) recouvre ses voisins, icône ExternalLink du curseur suiveur à son coin |
| `05-fr-1440-inspection-bord-droit-defilement.png` | Inspection, souris à 14 px du bord droit | Le texte a défilé, le dernier caractère visible est coupé net au bord de la zone |
| `06-fr-1440-copie-contexte-non-securise-rien-ne-change.png` | Clic sur Copier en contexte non sécurisé | Le bouton reste « Copier », pas de coche, pas de pastille d'historique (voir écart 1) |
| `07-fr-1440-scramble-glisser-masque.png` | Glisser du curseur de longueur, mot de passe masqué | Puces du scramble, entropie et taille qui changent en direct |
| `08-fr-1440-scramble-glisser-visible.png` | Idem, mot de passe visible | Texte aléatoire « matrice » |
| `09-fr-1440-copie-ok-bouton-copie-localhost.png` | Copier sur `localhost` | Bouton qui passe au vert « Copié ! » avec coche (la pastille « 1 » apparaît sur l'onglet Historique) |
| `10` à `18-fr-1440-palier-*.png` | Les huit paliers d'entropie, plus le cas post-quantique | Voir le tableau du §2.1 |
| `19-fr-1440-edition-taille-octets.png` | Clic sur « 72 octets » | Champ numérique en place |
| `20-fr-1440-octets-40-apres-edition.png` | Après saisie de 40 + Entrée | Le mode octets reste actif, longueur 40, 263 bits |
| `21-fr-1440-statistiques-ouvertes.png` | Statistiques ouvertes, page entière | 5 cartes de classes, Bcrypt, Compatibilité, section « Analyse de sécurité » (quatre fois « Âge de l'univers », mot de passe de 72 caractères) |
| `22-fr-1440-bcrypt-vert-panneau.png` | Carte Bcrypt verte cliquée | Panneau bleu « Compatibilité Bcrypt » |
| `23-fr-1440-compatibilite-verte-panneau.png` | Carte Compatibilité verte cliquée | Panneau « Compatibilité Unicode » (même texte vert ou jaune) |
| `24-fr-1440-bcrypt-jaune-limite-depassee.png` | Jeu Emojis, longueur 100 : cartes jaunes | Panneau Bcrypt, encadré jaune « Limite d'octets dépassée » et bouton « Limiter à 72 octets » |
| `25-fr-1440-compatibilite-jaune-panneau.png` | Idem, carte Compatibilité | « Risque de compatibilité détecté » et bouton « Aller à la vérification » |
| `26-fr-1440-aller-a-la-verification-defilement.png` | Après « Aller à la vérification » | La page a défilé, la carte Unicode est dépliée |
| `27-fr-1440-zxcvbn-en-calcul.png` | zxcvbn en calcul (mot de passe de 12 caractères) | Valeurs remplacées par du texte brouillé en police à chasse fixe |
| `28-fr-1440-zxcvbn-resultat.png` | Résultat zxcvbn | 2 minutes / 3 ans / Des millénaires / Des millions d'années |
| `29-fr-1440-zxcvbn-post-quantique.png` | Option post-quantique | 10 secondes / 3 heures / 4 jours / 69 jours, mention « (PQ: √Time) » |

### Préréglages et vérification Unicode (FR, 1440)
| Fichier | État | À lire |
|---|---|---|
| `30-fr-1440-presets-saisie-nom-sauvegarde.png` | Clic sur Sauvegarder | Champ de nom, coche, poubelle |
| `31-fr-1440-presets-sauvegarde-pastille-active.png` | « Mon preset » enregistré | Pastille créée (pas en surbrillance : `activeSet` vaut `null` au premier lancement) |
| `32-fr-1440-presets-pastille-defaut-basic-active.png` | Clic sur « Basic » | Barre gauche lumineuse et zoom sur la pastille active |
| `33-fr-1440-presets-shift-surcouche-suppression.png` et `33b-...-page.png` | Touche Shift maintenue | Poubelle rouge posée sur chaque préréglage utilisateur (le nom passe à 30 % d'opacité), mention « Maintenez Shift pour supprimer des préréglages » |
| `34-fr-1440-presets-modale-doublons-import.png` | Import d'un JSON avec un doublon | Modale « Préréglages en double », liste, « Écraser » et « Ignorer les doublons » |
| `35-fr-1440-presets-surcouche-glisser-deposer.png` | Glisser un fichier au-dessus de la page | Cadre pointillé « Déposer un fichier JSON pour importer » posé sur les pastilles (le texte chevauche « Sauvegarder », voir écart 14) |
| `36`, `37`, `38-fr-1440-presets-effacer-*.png` | Effacer, puis « Sûr ? », puis « VRAIMENT ? » | Bouton rouge pendant la confirmation, liste vide à la fin |
| `40-fr-1440-verification-unicode-depliee.png` | Carte Unicode dépliée | Avertissement jaune, trois étapes numérotées, statuts ✅ et ❌, conclusion verte. Le suffixe cunéiforme s'affiche en carré « tofu » dans cet environnement |

### Panneau Configuration (FR, 1440, fenêtre haute pour ne pas tronquer)
| Fichier | État | À lire |
|---|---|---|
| `41-fr-1440-config-panneau-complet-premier-lancement.png` | Panneau au premier lancement | Longueur `72 / 128`, groupe ASCII, jeux, Options, Avancé replié |
| `42-fr-1440-config-avance-deplie.png` | Avancé déplié (jeu ASCII) | Post-quantique, jeu personnalisé, obligatoires, interdits ; pas de « Garantir ASCII » |
| `43`, `44-fr-1440-config-edition-*.png` | Clic sur la longueur, puis sur le max | Champs numériques en place |
| `45-fr-1440-config-longueur-aleatoire-active.png` | Longueur aléatoire | Affichage `~100 (100) / 500` |
| `50` à `54-fr-1440-config-jeu-actif-*.png` | Chacun des cinq jeux actif (ASCII Étendu, Symboles, Langues, Emojis, Tout Unicode) | Cases ASCII estompées avec le badge violet « Inclus dans <jeu> », jeu actif plein, enfants teintés |
| `55-fr-1440-config-survol-jeu-langues-actives.png` | Survol de « Langues Actives » avec Emojis actif | Jeu survolé à fond 0.35 et zoom 1.08 |
| `56-fr-1440-config-jeu-personnalise-ABC.png` | Jeu personnalisé « ABC » | Standard désactivé, interrupteur « Inclure les caractères standards » |
| `57-fr-1440-config-conflit-obligatoires-interdits.png` | Obligatoires `xy@`, interdits `@y!` | Deux champs rouges, « Supprimer le doublon » sur chacun, encadré jaune « Conflit détecté » |
| `58-fr-1440-config-perso-plus-standard-poids.png` | Personnalisé + standard réactivé | Libellé « Ajouter des caractères au jeu », « Augmenter prob. personnalisée (~5 %) » |
| `59-fr-1440-helppopover-ouverte.png` | HelpPopover « Longueur aléatoire » ouverte | Bulle vitrée avec X, titre rose, la carte parente reste en survol forcé |
| `60-fr-1440-menu-hamburger-ouvert.png` | Menu | LANGUE (🇫🇷 FR, 🇬🇧 EN), Code source, À propos grisé |

### Historique (FR, 1440, sur `localhost`)
| Fichier | État |
|---|---|
| `61-...-historique-vide.png` | « Aucun historique. Les mots de passe générés apparaîtront ici quand copiés. » |
| `62-...-historique-rempli-5-entrees.png` | Cinq entrées, mots de passe masqués, pastille « 5 » sur l'onglet |
| `63-...-historique-favori-remonte-en-tete.png` | Une étoile jaune : l'entrée passe en tête |
| `64-...-historique-renommage-en-cours.png` | Crayon cliqué, saisie du nom |
| `65-...-historique-tout-visible.png` | Œil global : tous les mots de passe visibles, tronqués avec « ... » |
| `66-...-historique-clic-carte-toast-copie.png` | Clic sur une carte : toast « Copié dans le presse-papiers » |
| `67-...-historique-apres-effacer-favoris-conserves.png` | Après « Effacer » (dialogue natif) : seul le favori reste |

### Mobile 390 (FR)
`70` premier lancement (page entière), `71` carte visible, `72` inspection (la carte s'élargit à 1273 px, voir bugs.md), `73` statistiques, `74` carte Unicode dépliée, `75` menu, `76` configuration avec Avancé déplié, `77` historique vide.

### Anglais
`80-en-1440-premier-lancement.png`, `81-en-1440-statistiques-zxcvbn.png`, `82-en-1440-menu-hamburger.png`, `83-en-1440-config-avance-deplie.png`, `84-en-1440-historique-vide.png`, `85-bascule-fr-vers-en-via-menu.png`.

### Firefox
`90-firefox-fr-1440-premier-lancement.png` et `91-firefox-fr-1440-inspection-repos.png` (rendu quasi identique à Chromium hors inspection).

### Bugs
Détaillés dans `bugs.md` : `bug1-*` (inspection) et `bug2-*` (points masqués).

## 2. Écarts entre l'inventaire et le rendu réel

Légende : CONFIRMÉ (l'exécution donne ce que l'inventaire avait déduit), PRÉCISÉ (vrai, avec un détail utile), CONTREDIT ou NOUVEAU (l'inventaire ne le voyait pas).

### Les plus importants
1. **NOUVEAU, la copie ne marche pas du tout en contexte non sécurisé (celui d'Arnaud).** `navigator.clipboard` est `undefined` sur `http://10.160.1.100:5186`, donc `navigator.clipboard.writeText(...)` lève une `TypeError` (`Cannot read properties of undefined (reading 'writeText')`) à la première ligne de `copyToClipboard` (GeneratorPanel.jsx:473). Conséquences mesurées : le bouton reste « Copier », la coche verte « Copié ! » n'apparaît jamais, et SURTOUT l'entrée n'est jamais ajoutée à l'historique, puisque `setCopied` et `onCopyPassword` viennent après l'exception. Même appel non gardé dans HistoryPanel.jsx:68 et UnicodeChecker.jsx:177 (non mesuré séparément). L'inventaire notait « sans gestion d'erreur » sans voir que l'historique en dépend. Sur `localhost` (contexte sécurisé) tout fonctionne. À reprendre : `copyText` avec repli, et l'historique ne doit plus dépendre du succès du presse-papiers.
2. **NOUVEAU, sous 1100 px de large, le mode inspection casse la mise en page.** La colonne unique est en `grid-template-columns: 1fr` (App.css:54, c'est `minmax(auto,1fr)`), alors que la version deux colonnes utilise `minmax(0, ...)` (App.css:305). Le texte du mode inspection est en `white-space: nowrap` : la colonne s'élargit à la largeur du texte (carte de 2 500 px pour 160 caractères, 1 273 px pour 72 caractères à 390 px), le `span` défileur fait la largeur de son contenu, donc il n'a plus rien à faire défiler, et la page déborde (`document.scrollWidth` 2 591 pour une fenêtre de 390). Mesures et captures dans `bugs.md`. L'inventaire donnait « grille à une colonne » sans voir ce piège.
3. **CONTREDIT, `animate-pulse`, `md:*`, `bg-primary/10`, `text-[0.8em]`, `animate-in`, `fade-in`, `slide-in-from-top-2`, `bg-white/5` : aucune de ces classes n'est définie** (vérifié dans les feuilles de style chargées). Effets réels mesurés : le statut « ✅ UTF-8 valide » de la vérification Unicode n'est PAS vert, il est blanc cassé `rgb(244,246,255)` (classe `text-green-500` absente) ; le « (PQ) » de l'entropie n'est PAS ambre, il est gris `rgba(244,246,255,0.6)` ; le scramble ne pulse pas ; la case ASCII cochée n'a pas de fond `bg-primary/10` (fond transparent), seule sa bordure et sa coche portent l'état. Les statuts ❌ sont bien rouges (`text-red-500` existe).
4. **PRÉCISÉ, tailles des jeux : l'inventaire avait raison au chiffre près.** Tooltips lus dans le DOM : ASCII « 95 caractères », ASCII Étendu 527, Avec Symboles 1 119, Langues Actives 1 945, Avec Emojis 3 816, Tout Unicode 57 457 (séparateur de milliers français, espace insécable fine). Le navigateur et le calcul Python concordent. Pourcentages affichés sur les boutons : 100 %, 6.64 %, 3.39 %, 1.95 %, 0.92 % (ASCII n'a pas de pourcentage).
5. **PRÉCISÉ, les tooltips des cases ASCII sont en anglais dans l'interface FR** : « 26 characters », « 26 characters », « 10 characters », « 9 characters », « 24 characters ». Celui du groupe ASCII mélange les langues : « All the basic symbols (U+0000-00FF) // 95 caractères » (la plage annoncée est fausse, le jeu fait U+0000-007F filtré). Les tooltips des jeux sont en français : « + BMP complet (CJK, Technique...) », « + Emojis (🎉🔥💻...) », « + Grec, Cyrillique, Hébreu, Arabe (αБא...) », « + Flèches, Maths, Monnaie (→∑€...) », « + Plus de symboles (Latin étendu A & B (U+0100-024F)) ».
6. **NOUVEAU, build `single` : pas un fichier unique, et il ne marche pas sous Chromium.** `bun run single` produit `dist/index.html` (366 Ko, JS et CSS inlinés) ET `dist/zxcvbnWorker-<hash>.js` (819 Ko) à côté, non inliné. Ouvert en `file://` : Chromium affiche une PAGE BLANCHE (erreur non rattrapée `Failed to construct 'Worker': Script at 'file:///.../zxcvbnWorker-....js' cannot be accessed from origin 'null'`, l'application entière ne démarre pas) ; Firefox démarre et zxcvbn fonctionne SI le fichier du worker reste à côté de `index.html` ; si on copie `index.html` seul, l'application s'affiche mais la section zxcvbn reste éternellement « en calcul » (texte brouillé). La feuille Google Fonts reste un lien externe (requêtes `fonts.googleapis.com` et `fonts.gstatic.com` observées en `file://`).
7. **PRÉCISÉ, paliers d'entropie** (valeurs mesurées ; voir §2.1). La barre déborde bien de la piste : remplissage de 37.8 px à 243.6 px (piste) pour les paliers jusqu'à Excellent, puis 433 px (Excessif) et 623 px (Paranoïaque et Démon Absolu), soit 2.6 fois la piste. La piste passe à l'opacité 0.3 au-delà de 100 bits. Au palier Démon Absolu, les cartes Bcrypt et Compatibilité sont jaunes (3 000 octets).
8. **NOUVEAU, `<html lang>` reste « en » en français** (confirmé : jamais mis à jour). `localStorage.app_language` contient la chaîne JSON `"en"` (guillemets inclus).
9. **PRÉCISÉ, polices** : voir §3. Les quatre familles Google ne couvrent NI le CJK, NI l'écriture cunéiforme, NI les hiéroglyphes, NI les emojis couleur. Dans cet environnement, le CJK vient de WenQuanYi et d'Unifont (système), les emojis de Noto Color Emoji (système), et le suffixe cunéiforme de la vérification Unicode s'affiche en « tofu » (▯). Le rendu de « Tout Unicode » dépend donc de l'OS. `Inter`, `Fira Code`, `Roboto Mono` ne sont jamais chargées : la police du corps est le repli (`-apple-system`, `Segoe UI`, `Roboto`, `Helvetica`, `Arial`, soit Liberation Sans ici).
10. **PRÉCISÉ, zxcvbn réel** : valeurs réelles seulement sous 40 caractères. Mot de passe de 12 caractères (79 bits) : « 2 minutes », « 3 ans », « Des millénaires », « Des millions d'années ». Avec le post-quantique : « 10 secondes », « 3 heures », « 4 jours », « 69 jours », chacun suivi de « (PQ: √Time) ». Au premier lancement (72 caractères), les quatre valeurs sont « Âge de l'univers » sans calcul. L'avertissement `feedback.warning` est vide pour un mot de passe aléatoire (jamais vu à l'écran). La section existe dans le DOM statistiques fermées, avec opacité 0.
11. **PRÉCISÉ, mode octets au premier lancement** : confirmé. `usr_gen_params` contient `targetByteSize: 72`, `activeSet: null`, longueur affichée 72 (en ASCII, octets et caractères coïncident). Avec le jeu Emojis, la même cible de 72 octets donne 36 caractères. L'édition de la taille (clic sur « 72 octets ») ou le bouton « Limiter à 72 octets » (qui rend bien 72 octets, 334 bits avec emojis) reste en mode octets ; l'édition de la longueur ou du max en sort.
12. **CONFIRMÉ, aucun préréglage n'est en surbrillance au premier lancement** (Extended compris), et un préréglage sauvegardé à ce moment-là a `activeSet: null` et `configDiff: {}`.
13. **CONFIRMÉ, format d'export** : fichier `unknown_secret_presets.json`, `[{name, activeSet, configDiff}]`. Détail : le diff de « Basic » contient `"advanced": false` (clé issue de `defaults.json`) en plus de `length`, `tokens`, `maxPossible`, `targetByteSize`.
14. **NOUVEAU, la surcouche de glisser-déposer est translucide** : son texte (« Déposer un fichier JSON pour importer » / « Les préréglages seront ajoutés à votre liste ») se superpose aux pastilles (« Sauvegarder » est lisible à travers). Et n'importe quel `dragenter` sur la page (texte, image, pas seulement un fichier) l'ouvre (le déclencheur est `document.dragenter`, sans test du type).
15. **PRÉCISÉ, infobulle d'inspection** : le titre est `U+77 - Click to inspect` (SANS remplissage à 4 chiffres), alors que l'URL compart.com utilise `U+0077` (`padStart(4)`). Masqué : « Click to reveal Unicode info ». Le curseur suiveur est un portail fixe qui reste invisible tant qu'aucun `span` n'est survolé.
16. **NOUVEAU, la hauteur du champ d'inspection change avec le contenu** : 27 px en ASCII, 43 px dès qu'un caractère tombe sur une police de repli (Emojis, Tout Unicode). La carte « saute » donc quand on change de jeu en inspection.
17. **CONFIRMÉ, menu** : LANGUE (🇫🇷 FR, 🇬🇧 EN), « Code source », « À propos » désactivé (`disabled`, opacité 0.35). Le menu et l'en-tête flottent en permanence : les boutons ne sont jamais « stables » pour Playwright (clics forcés).
18. **CONFIRMÉ, historique** : l'heure est en 24 h au format du navigateur (`11:13:52`), entropie jamais affichée, dialogue natif « Effacer tout l'historique ? Les favoris seront conservés. », le favori survit. Les ids des entrées sont des nombres aléatoires (`Math.random`), pas des horodatages.
19. **PRÉCISÉ, mobile 390** : le sous-titre passe sur deux lignes, le libellé « COMPATIBILITÉ » est tronqué (« COMPATIBILI… »), la carte Unicode et les préréglages s'empilent, sans débordement tant que le mode inspection est inactif (`scrollWidth` 390).
20. **CONFIRMÉ, conflit** : « Conflit détecté : Certains caractères apparaissent dans les deux champs « Obligatoires » et « Interdits ». C'est impossible à satisfaire (y @). » (les caractères sont listés dans l'ordre de la liste des obligatoires, y compris les doublons du champ).

### 2.1 Paliers d'entropie, valeurs mesurées (FR, 1440)
| Capture | Jeu et longueur | Libellé | Bits affichés | Octets | Couleur du libellé | Remplissage (piste = 243.6 px) |
|---|---|---|---|---|---|---|
| 10 | ASCII, 2, sans compatibilité | Très Faible | 14 | 2 | `rgb(239,68,68)` | 37.8 px |
| 11 | ASCII, 4 | Faible | 27 | 4 | `rgb(249,115,22)` | 65.8 px |
| 12 | ASCII, 8 | Moyen | 53 | 8 | `rgb(251,191,36)` | 129.1 px |
| 13 | ASCII, 12 | Fort | 79 | 12 | `rgb(79,216,255)` | 169.3 px |
| 14 | ASCII, 50 | Excellent | 329 | 50 | `rgb(16,185,129)` | 243.6 px |
| 15 | Tout Unicode, 50 | Excessif | 791 | 139 | `rgb(139,92,246)` | 433.4 px |
| 16 | Tout Unicode, 500 | Paranoïaque | 7 906 | 1 492 | `rgb(217,70,239)` | 623.2 px |
| 17 | Tout Unicode, 1 000 | Démon Absolu | 15 811 | 2 980 | `rgb(10,10,10)` + halo or | 623.2 px, barre noire à rayures or |
| 18 | Tout Unicode, 2 000, post-quantique | Démon Absolu | 15 811 (PQ) | 5 988 | idem | idem |

Avec le post-quantique, les bits AFFICHÉS sont déjà divisés par 2 (2 000 caractères de Tout Unicode font 31 622 bits bruts, la ligne montre 15 811 suivis de « (PQ) », et le palier Démon Absolu se lit sur cette valeur divisée). Les bits dépassent de 1 la valeur théorique (L·log2 N), comme l'inventaire l'avait déduit (2 caractères ASCII : 13.1 attendu, 14 affiché).

### 2.2 Libellés exacts relevés (FR)
- En-tête : « UnknownSecret » / « GÉNÉRATEUR DE MOTS DE PASSE PREMIUM ». Onglets : « Configuration » (identique en EN, non traduit) et « Historique » (« History » en EN).
- Meter : « Taille (utf-8) : », « 72 octets », « Comb. : », « Entropie : », « NIVEAU DE SÉCURITÉ ». Cartes : MINUSCULES, MAJUSCULES, CHIFFRES, EMOJIS, SYMBOLES, BCRYPT, COMPATIBILITÉ.
- zxcvbn : « Analyse de sécurité », « Fuite de données (Sécurité faible) (10B/sec) », « Fuite de données (Sécurité forte) (10k/sec) », « Tentatives de connexion (Illimitées) (10/sec) », « Tentatives de connexion (Limitées) (100/hour) », « Algorithme : zxcvbn ».
- Préréglages : « Configurations personnalisées », « Sauvegarder », « Configurations par défaut », « Basic », « Extended », « Full ».
- Panneau : « Configuration », « Réinitialiser », « LONGUEUR DU MOT DE PASSE », « ASCII », « JEU DE CARACTÈRES », « OPTIONS », « LONGUEUR ALÉATOIRE (JUSQU'À - 5% ) », « ASSURER LA COMPATIBILITÉ », « AVANCÉ », « RÉSISTANCE POST-QUANTIQUE », « GARANTIR ASCII (>= 5% ) », « JEU DE CARACTÈRES PERSONNALISÉ » (« Ajouter des caractères (ex. ñçµ...) »), « CARACTÈRES OBLIGATOIRES » (« ex. @ö5 »), « CARACTÈRES INTERDITS » (« ex. I1l0O »).
- EN : « Copy Password », « Size (utf-8): 72 bytes », « Comb: », « Entropy: », « SECURITY STRENGTH », « Security Analysis », « RANDOMIZE LENGTH (DOWN TO - 5% ) », « POST-QUANTUM STRENGTH », « MUST INCLUDE CHARACTERS », « FORBIDDEN CHARACTERS », « No history yet. », « Copied to clipboard ».
- Le bouton principal s'intitule « Copier » en FR (l'inventaire écrivait « Copier / Copy Password » : c'est « Copier » en FR, « Copy Password » en EN).

### 2.3 Couleurs effectives relevées
- Carte active : fond `rgba(16,185,129,0.1)`, bordure `rgba(16,185,129,0.3)`, texte `rgb(52,211,153)`. Carte neutre (Emojis à 0) : fond `rgba(255,255,255,0.05)`, texte `rgba(255,255,255,0.5)`. Carte « caution » (Bcrypt jaune) : fond `rgba(234,179,8,0.1)`, bordure `rgba(234,179,8,0.3)`, texte `rgb(250,204,21)`.
- Boutons de jeu : actif `rgb(79,70,229)` zoom 1.08 ; enfant `rgba(79,70,229,0.2)` zoom 1.02 ; survolé `rgba(79,70,229,0.35)` zoom 1.08 ; inactif `rgba(0,0,0,0.2)`.
- Animations en cours au repos : `ambient-float` (en-tête), `radiant` (texte), `spectacularEntrance` ; aucune `pulse`.

## 3. Polices : ce qui est réellement téléchargé

Feuille demandée (index.html:11-15) : `family=Noto+Sans&family=Noto+Sans+Math&family=Noto+Sans+Symbols&family=Noto+Sans+Symbols+2&display=swap`. La feuille CSS pèse 10 671 octets et déclare 18 `@font-face`, tous en poids 400 et style normal (les titres en 700 et 800 sont donc en gras synthétique). Les fichiers sont des `woff2` découpés par `unicode-range`, téléchargés à la demande.

**Catalogue complet (si on embarque tout), 935 972 octets pour 18 fichiers :**
| Famille | Sous-ensembles (octets) | Total |
|---|---|---|
| Noto Sans | latin 13 120, latin-ext 55 640, cyrillic 7 096, cyrillic-ext 22 220, greek 7 888, greek-ext 4 872, devanagari 42 676, vietnamese 5 316 | 158 828 (8 fichiers) |
| Noto Sans Math | un seul fichier | 270 516 |
| Noto Sans Symbols | symbols 57 708, latin 11 348, latin-ext 7 256 | 76 312 (3 fichiers) |
| Noto Sans Symbols 2 | symbols 382 424, latin 15 824, latin-ext 10 124, math 12 748, braille 5 620, mayan-numerals 3 576 | 430 316 (6 fichiers) |

**Requêtes réellement observées (via `10.160.1.100:5186`) :**
- Au chargement : 1 fichier, `Noto Sans latin`, 13 120 octets (plus la feuille CSS de 10 671 octets). C'est tout ce que voit un utilisateur en ASCII.
- Chromium, Tout Unicode visible : 7 fichiers, 776 936 octets (Noto Sans latin, devanagari, greek-ext ; Noto Sans Math ; Noto Sans Symbols symbols ; Noto Sans Symbols 2 symbols et braille).
- Firefox, Tout Unicode visible : 5 fichiers, 406 240 octets (Noto Sans latin, cyrillic-ext, devanagari ; Math ; Symbols symbols). Les deux moteurs ne téléchargent pas les mêmes sous-ensembles (ils dépendent des caractères tirés).
- Limites de couverture : aucun de ces fichiers ne contient de CJK, d'emojis couleur, de cunéiforme ni de hiéroglyphes ; le critère d'Arnaud (« afficher le plus de caractères possibles ») ne sera pas rempli par ces seules familles. Pour « Tout Unicode » il faudrait ajouter une famille de repli large (par exemple une Noto Sans CJK en sous-ensemble ou une police type Unifont), au prix du poids.
- Pile `font-family` effective des champs : `"Noto Sans", "Noto Sans Math", "Noto Sans Symbols", "Noto Sans Symbols 2", "Fira Code", "Roboto Mono", "Segoe UI Emoji", "Segoe UI Symbol", "Apple Color Emoji", "Noto Color Emoji", monospace`. Les polices système suivantes sont des replis : Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji.
- Si Google est bloqué (réseau, bloqueur), la pile retombe sur `monospace` : les points masqués changent alors de taille et d'espacement (voir `bugs.md`, bug 2).
