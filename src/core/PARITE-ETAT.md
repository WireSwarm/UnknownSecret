# Parité du cœur d'état (lot M1b)

Ce fichier liste ce que le lot M1b a trouvé en reprenant l'origine (`origin/main`, v1.0.2, `1c6a2d4`, dossier `legacy/` jusqu'au 2026-12-02) : des comportements surprenants (reproduits, testés, **pas corrigés**) et des erreurs dans les textes d'origine (non réécrites). Chaque ligne se tranche par Arnaud. Les numéros continuent ceux de `docs/specs/refonte.md` §11 (Q1 à Q13).

## Questions

- **Q14. « Supprimer le doublon » ne retire pas un emoji.** L'oracle découpe avec `split('')` (unités UTF-16) alors que la détection du conflit passe par des points de code (`new Set(chaîne)`). Un emoji à la fois obligatoire et interdit reste donc signalé en conflit après le clic (`GeneratorPanel.jsx:2021` et `2075`). Test : `config.test.ts`, « surprise (Q14) ». Défaut : comme l'origine.
- **Q15. Curseur à l'envers.** Sans « Assurer la compatibilité », le maximum peut descendre à 1 à 3 ; en activant ensuite la compatibilité la longueur passe à 4 mais le maximum reste inférieur : le curseur a un minimum de 4 pour un maximum de 2 (`handleMaxChange` l.549 et interrupteur l.1764). Test : `config.test.ts`, « surprise (Q15) ». Défaut : comme l'origine.
- **Q16. Plancher flottant de la longueur aléatoire.** `Math.floor(L * (1 - d/100))` perd parfois 1 par erreur d'arrondi (L=10, d=80 donne 1 au lieu de 2 ; 643 couples sur L ≤ 1000 et d ≤ 100) (`passwordGen.js:337`). Le minimum réel est donc parfois plus bas que celui annoncé par les maths. Test : `config.test.ts`, « surprise (Q16) ». Défaut : comme l'origine.
- **Q17. Pluriel des durées.** `time_seconds` etc. ne gèrent pas le singulier : « 1 secondes », « 1 seconds », « 1 minutes ». Le seul cas atteignable est 1 seconde (le chiffre 1 en minutes, heures ou jours l'est aussi, à l'arrondi près). Test : `crack.test.ts`. Défaut : comme l'origine.
- **Q18. Raccourci zxcvbn et post-quantique.** Le résultat fixe 1e25 s affiche « Âge de l'univers » ; avec l'option post-quantique, la racine carrée (3,2e12 s) affiche « Des millénaires ». Un mot de passe de 40 caractères ou plus paraît donc moins solide en PQ qu'en classique, sans calcul réel dans les deux cas (inv. §6.10). Test : `crack.test.ts`. Défaut : comme l'origine.
- **Q19. « seraont » en français.** `new_presets_added_n` écrit `sera${n > 1 ? 'ont' : ''}` : au pluriel, « 3 nouveaux préréglages seraont ajoutés. » (au lieu de « seront »). Texte repris à l'identique pour garder la parité (test), mais c'est une faute visible dès que la modale de doublons apparaît avec plus d'un nouveau préréglage. Défaut : comme l'origine, à corriger sur ta demande.
- **Q20. Écarts de normalisation à l'import et à la lecture (tolérance voulue par la spec §6).** Là où l'oracle gardait la valeur brute :
  - un `activeSet` absent, inconnu ou illisible devient `null` (l'oracle gardait `undefined` ou la chaîne) ;
  - les clés inconnues d'un `configDiff` ou d'une configuration enregistrée sont écartées (l'oracle les gardait, et elles ressortaient à l'export) ;
  - un champ du mauvais type retombe sur son défaut (l'oracle le gardait tel quel) ;
  - à la lecture de `usr_gen_presets`, une entrée sans `id` ou sans nom texte est écartée (l'oracle plantait plus tard sur `p.name.toLowerCase()`) ;
  - une langue enregistrée autre que `fr` ou `en` retombe sur la détection (l'oracle gardait la valeur, qui affichait de l'anglais).
  Cas où le résultat visible diffère de l'oracle : un préréglage importé sans `activeSet` s'allume désormais s'il correspond à la configuration courante sans jeu actif ; à l'origine il ne s'allumait jamais (`undefined !== null`). Défaut : tolérance de la spec.
- **Q21. Cocher une case ASCII alors qu'un jeu étendu est actif fait perdre ce jeu.** Les jetons sont reconstruits des seules cinq cases (`handleCheckboxToggle` l.524) : le jeu actif passe à `null` (ou `ascii` si les cinq sont cochées). Les cases sont estompées avec « Inclus dans <jeu> » dans ce cas, mais restent cliquables à l'origine. Test : `config.test.ts`. Défaut : comme l'origine.
- **Q22. Pas de comparaison des clés dans la détection du préréglage actif.** À l'origine `JSON.stringify` rendait la détection sensible à l'ordre des clés ; ici elle compare les valeurs clé par clé (spec P26). Le résultat est identique pour toute configuration produite par l'application. Test de parité : `presets.test.ts`.
- **Q23. Raccourci zxcvbn en unités UTF-16.** `password.length >= 40` compte des unités UTF-16 : 20 emojis suffisent. Déjà connu (inv. §6.10), reproduit et testé.
- **Q24. Doublons dans le fichier d'import.** La détection ne compare qu'aux préréglages existants : un fichier contenant deux fois le même nom l'ajoute deux fois. Un nom vide est accepté. Comme l'origine.
- **Q25. Clés de traduction jusque-là inutilisées.** `tab_config`, `tab_history` et `app_subtitle` existaient dans `translations.js` sans être appelées (l'interface codait en dur « Configuration », « History » et le sous-titre). Elles servent maintenant ; il n'y a donc pas de clé nouvelle pour ces trois textes.

## Erreurs repérées dans les textes d'origine (non modifiées)

- `new_presets_added_n` (FR) : « seraont » au pluriel (Q19).
- `about_desc` (FR et EN) : « plus de 60 langues » (inv. §6.20, affirmation invérifiable).
- `ascii_group_tooltip` (nouvelle clé, texte d'origine EN repris) : annonce « U+0000-00FF » alors que le jeu `ascii` est U+0000-007F filtré (95 caractères). Le FR reprend la même plage pour rester cohérent.
- `must_include_help` (EN) : parle d'un « mode Alphanumeric » qui n'existe plus dans l'interface ; la version FR n'en parle pas.
- `included_by` : « Inclus dans » avec une espace finale en FR, « Included by » sans espace en EN, alors que l'interface ajoute déjà une espace avant le nom du jeu (double espace en FR, absorbé par le HTML).
- `compat_confirmed` (EN) contient un cadratin (U+2014). Il est conservé dans la valeur (le test de parité le vérifie) et écrit sous forme d'échappement Unicode dans `en-legacy.ts` pour que `check:tirets` passe sans changer le texte. Le FR de la même clé utilise une virgule.
- Vouvoiement dans les textes FR d'origine : `bcrypt_exceeded_desc` (« Vos caractères »), `compat_risk_desc` (« Votre jeu »), `lockout_warning_desc` (« Assurez-vous »), `step1_desc` (« Utilisez »), `step2_desc` (« Déconnectez-vous »), `unicode_check_sub` (« Testez »), `compat_confirmed` (« votre système », « vous pouvez »), `hold_shift_pre` (« Maintenez »), `presets_added_to_list` (« votre liste »). Les textes FR nouveaux sont au tutoiement, les anciens ne sont pas réécrits.
- Pluriel : « 1 secondes », « 1 seconds » (Q17).
- `post_quantum_help` (FR) : « divise l'entropie effective par deux (racine carrée), donc nous divisons l'entropie par 2 » : la phrase mélange la racine carrée de l'espace de recherche et la division des bits.

## Fichiers de ce lot

`config.ts`, `presets.ts`, `stats.ts`, `crack.ts`, `unicode-check.ts`, `history.ts`, `storage-keys.ts`, `i18n/` (`en-legacy.ts` et `fr-legacy.ts` repris de `translations.js`, `extra.ts` pour les clés nouvelles, `index.ts`), `parite.test-utils.ts` (lecture des fixtures de parité figées, qui ont remplacé l'oracle `legacy/` retiré le 2026-12-02).
