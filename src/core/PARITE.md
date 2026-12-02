# Parité du cœur de génération (lot M1a) avec l'oracle d'origine (figé en fixtures)

Oracle : l'origine (`origin/main`, v1.0.2, `1c6a2d4`), qui était dans `legacy/` jusqu'au 2026-12-02 ; ses sorties sont figées dans `src/core/__fixtures__/parite-*.json` et les tests comparent le cœur à ces fixtures. Fichiers d'origine : `src/utils/passwordGen.js` (jeux, aléa, génération, entropie), `GeneratorPanel.jsx` `handleGenerate` (pool, pondération), `EntropyMeter.jsx` (paliers, barre, notation scientifique). Fichiers : `random.ts`, `charsets.ts`, `pool.ts`, `generate.ts`, `entropy.ts`. Les helpers de test sont `random.test-utils.ts` (suites déterministes) et `parite.test-utils.ts` (lecture des fixtures de parité figées).

## Ce qui est prouvé identique (tests de parité, verts)

- **`buildCharset`** : identique élément par élément pour chacun des 7 jeux de la hiérarchie, pour les 32 combinaisons de cases individuelles croisées avec chaque jeu et sans jeu (256 cas), pour des jetons multiples, inconnus ou dans le désordre, pour les ajouts (`includeChars`) et les exclusions (`excludeChars`) dont les emojis.
- **Tailles des jeux** : alphanums 62, ascii 95, ascii_extended 527, symbols_set 1119, active_languages 1945, emojis 3816, all_unicode 57457 (identiques à l'oracle).
- **Liste d'interdits** : la recherche binaire donne le même résultat qu'un balayage linéaire pour tous les points de code de U+0000 à U+1FFFF.
- **`generatePassword`** : même sortie caractère par caractère, même entropie, mêmes combinaisons, et même nombre de tirages consommés (la suite d'aléa repart au même point des deux côtés) sur une grille : les deux modes, longueur 0 à 333, jeux de 3 à 57457 éléments, longueur aléatoire (écarts de -5 à 150), ratio ASCII (0 à 250 %), obligatoires (emojis, plus longs que la longueur), `ensureRobustness` avec chacune des 16 combinaisons de groupes croisées avec 5 formes de `symbols`, cible en octets de 1 à 80 sur 5 jeux, jeu de caractères de 4 octets seulement, jeu vide, jeu en chaîne, longueur en chaîne, longueur 25 001 (cession de la main à 10 000 et 20 000), seuil 49 999, 50 000 et 50 001.
- **Entropie et combinaisons** : `computeEntropy` suit l'oracle (BigInt sous 50 000, `Math.round(L*log2 N)` au-delà, sans combinaisons).
- **Paliers, barre, halo, atténuation** : le vrai composant `EntropyMeter.jsx` est rendu côté serveur (Vitest) et comparé à `strengthTier` sur environ 4 000 valeurs d'entropie (tous les entiers de 0 à 3000, un pas de 37 jusqu'à 40 000, les seuils et leurs voisins), avec et sans post-quantique : même palier, même largeur CSS (`calc(...)` au caractère près), même halo, même atténuation de la piste, même valeur affichée.
- **Notation scientifique** : même texte que le composant d'origine sur 12 valeurs (dont `3^5000` et les arrondis 9995).
- **Pool** : `buildPool` rend le même tableau que la transcription littérale de `handleGenerate` sur une grille (5 jeux de jetons, 5 jeux personnalisés, 11 poids, standard désactivé ou non), exclusions vides ; même `k` de pondération sur une grille (P, S, C) de 315 cas.

## Écarts voulus (décidés par Arnaud, section 8 de la spec)

- **C3** (`random.ts`) : `cryptoRandomInt` tire par rejet (`makeRandomInt`). Les tests de parité injectent l'aléa des deux côtés par modulo : ils restent valables. Tests : source scriptée qui prouve le rejet, khi-deux sous graine fixe (le modulo d'origine échoue au même test), `max` invalide refusé.
- **C1** (`pool.ts`, `generate.ts`) : un caractère interdit n'apparaît jamais, dans les deux modes. Cause de l'ancien défaut : `handleGenerate` appelle `buildCharset({ tokens, exclude, include })` alors que la fonction lit `excludeChars` et `includeChars` : le jeu standard n'était jamais filtré, et seuls le jeu personnalisé (filtré à part) l'étaient. Désormais : le pool filtre tout ; `generatePassword` reçoit `excludeChars` et filtre aussi le jeu fourni, les classes de robustesse (une classe entièrement interdite n'injecte rien), le ratio ASCII (tout l'ASCII interdit : rien d'injecté) et les obligatoires. Q11 (défaut) : obligatoire et interdit à la fois, l'interdit gagne, pas d'injection. Q12 (défaut) : les obligatoires sont injectés sans entrer dans le pool, comme l'oracle. Tests : cas de repro, pool égal à l'oracle avec le bon nom de paramètre, propriété sur 1 200 configurations. Avec exclusions vides, la sortie reste celle de l'oracle (tests de l'étape 1 inchangés).
- **Hors comportement** : le pool remplit la liste par une boucle au lieu de `push(...customPool)` (l'oracle plante au-delà d'environ 120 000 éléments, sans conséquence aujourd'hui) ; `buildCharset` et `getCharsetSizes` rendent des types précis ; `combinations` est optionnel (absent comme dans l'oracle).

## Questions (comportements d'origine surprenants, reproduits et non corrigés)

1. **Entropie sous 50 000** : `bitlength(N^L)` vaut `floor(L*log2 N) + 1`, soit jusqu'à 1 bit de plus que `round(L*log2 N)` utilisé à partir de 50 000 (petit saut au seuil). Voulu ?
2. **Entropie du pool pondéré** : N est la taille du pool avec doublons (jeu personnalisé répété k fois), et les caractères injectés (obligatoires, robustesse, ratio ASCII) ne sont pas décomptés : l'affichage surestime l'entropie réelle. Voulu ?
3. **Taille du pool pondéré** : jusqu'à environ 99 fois la taille du jeu standard (près de 5,7 millions d'éléments pour Tout Unicode). Reproduit tel quel : une pondération sans matérialisation changerait l'indexation de l'aléa.
4. **Ratio ASCII** : injecte toujours dans les 94 caractères alphanumériques et symboles ASCII, même si le jeu actif n'en contient aucun, et ignore `activeGroups`. Voulu ? (C1 le filtre désormais par les interdits.)
5. **Mode octets** : `ensureMinAscii` et la longueur sont ignorés ; les requis qui ne tiennent pas dans la cible sont écartés en silence ; la boucle s'arrête si plus aucun caractère ne tient (jeu de 4 octets seulement, reste de 1 à 3 octets).
6. **`requiredChars.slice(0, longueur)`** : si les requis dépassent la longueur, les derniers sont perdus (d'abord le ratio ASCII, puis la robustesse, puis les obligatoires de fin), sans signalement.
7. **`activeGroups.symbols`** : un tableau sans `'basic'` (y compris vide) injecte les 32 symboles ASCII ; `true` injecte les symboles courants.
8. **Jeu vide** : `{ password: '', entropy: 0 }` sans `combinations`. Longueur négative ou non entière en mode longueur : `RangeError` (`new Array`), reproduit.
9. **`includeChars` de `buildCharset`** : jamais utilisé par l'application (elle passe les « obligatoires » à `generatePassword`, pas au jeu). Gardé, testé en parité.
10. **`PRESETS`** de `passwordGen.js` : non repris ici, il relève de `presets.ts` (M1b).

## Non couvert par ce lot

Couleurs et libellés des paliers, animation de l'hélice (interface, M2) : le cœur expose l'identifiant de palier, les seuils, la largeur, le halo (`none`, `glow` au-dessus de 100 bits effectifs, `demon`) et l'atténuation de la piste (au-dessus de 100 bits effectifs).
