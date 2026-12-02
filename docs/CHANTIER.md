# Chantier UnknownSecret : le générateur de mots de passe aux normes Graphanet, puis dans l'ERP

Tu es le moteur de ce chantier. Arnaud est en plan secondaire : il répond à tes questions (une seule salve, un défaut par question) et valide les jalons. Tutoiement, FR, un seul tiret `-` (jamais de cadratin). Ce fichier est la mémoire du chantier : lis-le en entier, puis la section `## État` te dit où reprendre. Même méthode que le chantier 114 (MasqIP) : son `~/MasqIP/docs/CHANTIER.md` est le modèle, à relire pour le protocole et les pièges. Numéro de chantier côté ERP : à attribuer par Arnaud (115 à 119 sont pris ou réservés).

## Le problème

UnknownSecret (https://unknownsecret.pages.dev, dépôt `WireSwarm/UnknownSecret`) est un générateur de mots de passe à support UTF-8 complet : jeux de caractères emboîtés, mode par octets (limite Bcrypt), entropie et paliers de force, zxcvbn dans un Worker, inspection de caractères, préréglages (import, export), vérification de compatibilité Unicode, historique de session. Vite 8, React 19, JavaScript, sombre seul, FR et EN, aucun test, un composant de 2141 lignes.

- **But 1** : le mettre aux normes UI et UX de Graphanet et de l'ERP (socle, tokens, verre, capsules, clair et sombre, palette, raccourcis), comme MasqIP.
- **But 2** : l'intégrer à l'ERP au même endroit que Graphanet et MasqIP (rail, palette, raccourci), en N2 externe : image statique, route Caddy, jamais d'iframe.
- **Horizon** : publication future pour les clients ou pour tous, hors chantier, mais rien ne doit l'empêcher (base par variable, aucune hypothèse « je tourne sous l'ERP »).

## Règle d'or (Arnaud, 2026-12-02)

**« Toutes les features ont été minutieusement pensées et très bien réfléchies. »** On ne retire rien, on ne simplifie rien, on ne « corrige » pas un comportement parce qu'il surprend. La référence est `origin/main` (`1c6a2d4`, v1.0.2). Toute fonction, toute information affichée, toute couleur porteuse de sens, toute animation porteuse de sens, tout format d'import et d'export existe dans la refonte. On change la forme, jamais le contenu.

Conséquence directe : la section 6 de l'inventaire (« bugs, fragilités et risques ») a été écrite par un agent qui lisait le code sans connaître les intentions. **Ce ne sont PAS des corrections à faire : ce sont des questions à poser.** Un point de cette liste n'est corrigé que si Arnaud le dit.

**Les deux seuls bugs connus et confirmés par Arnaud** (test de repro d'abord) :
1. Le mode inspection de caractères « buggait » (symptôme exact à reproduire en phase 1 sur l'outil d'origine, puis à faire confirmer).
2. Les points qui remplacent le mot de passe masqué sont plus gros sous Firefox.

## Ce que tu sais déjà (ne ré-explore pas)

- **Inventaire de parité complet** : `docs/specs/parite/inventaire.md` (2026-12-02, lecture seule, sans build ni exécution : le rendu réel reste à capturer). Il couvre fichiers, interface fonction par fonction, logique pure, persistance et réseau, langues, raccourcis, tests, historique.
- Logique pure réutilisable : `src/utils/passwordGen.js` (pool de points de code, modes longueur et octets, entropie en BigInt). Le reste est noyé dans `GeneratorPanel.jsx` (pondération du jeu personnalisé, préréglages, paliers, statistiques, raccourci zxcvbn) : à extraire dans un cœur pur testé, sans changer un résultat.
- Persistance : `localStorage` (`usr_gen_params`, `usr_gen_presets`, `app_language`), `sessionStorage.password_history`. Aucun `fetch`, aucun analytics.
- Trois sorties vers des tiers : polices Google (index.html), clic d'inspection qui ouvre compart.com, lien GitHub. Une dépendance douteuse : `wrangler2@1.0.0` (pas un paquet Cloudflare). `framer-motion` n'est importé nulle part.
- Déploiement actuel : Cloudflare Pages depuis `dist/` (`wrangler.toml`), mécanisme exact inconnu (push sur `main` ou `wrangler pages deploy` à la main) : **ne rien pousser sur `main`** tant qu'Arnaud ne l'a pas dit. Les lots se mergent par PR dans `refonte`.
- `.gitignore` ignore `CLAUDE.md` : à lever en M0 pour versionner le `CLAUDE.md` du socle.
- Socle et normes : voir « Les normes de Graphanet » et « L'intégration de Graphanet dans l'ERP » dans `~/MasqIP/docs/CHANTIER.md`. MasqIP (`~/MasqIP`, branche `refonte`) est désormais le modèle le plus proche : shell, rail, thème, palette, raccourcis, toasts, `copyText` (repli hors contexte sécurisé), barres de défilement, Dockerfile, scripts `docker-*`, intégration ERP (PR asap-erp #256 : Caddy, compose, rail, palette, raccourci, tests ops).
- Pièges payés sur le 114 : l'outil s'ouvre en `http://10.160.1.100:<port>` (contexte non sécurisé : pas de `navigator.clipboard`, **et ici pas de `crypto.subtle` ; `crypto.getRandomValues` reste disponible**, à vérifier) ; Chromium sans tête masque les barres ; un `bun install --frozen-lockfile` dans chaque worktree d'agent ; `dev-suit-main.sh` ne recharge pas Caddy (`docker restart asap-erp-caddy-1` après un changement de `Caddyfile`) ; ne jamais conclure sur le seul code HTTP d'une route (repli SPA de Vite) ; push ghcr en local par `GITHUB_TOKEN="$(gh auth token --user WireSwarm)"` ; worktree ERP = `.env` copié + base `crm_<n>`.

## Décisions d'architecture proposées (calquées sur le 114, amendables par la spec)

1. Dépôt séparé, réécriture en place sur le socle de Graphanet et MasqIP : Bun, Vite 8, React 19, TypeScript strict, Tailwind 4, Zustand, Zod, Biome, Vitest, Playwright, `check:headers`, `check:tirets`. Pins identiques à `~/MasqIP/package.json`.
2. Outil statique, sans compte ni donnée hors du navigateur. Base Vite par variable, liens de retour et liens croisés par variables de build (vide = aucun bouton).
3. Intégration ERP = N2 externe : image `ghcr.io/wireswarm/unknownsecret:<sha>` (Caddy non-root, 8080), service compose épinglé, route Caddy par `handle_path`, lien pleine page depuis le rail.
4. Cœur pur `src/core/` sans React, testé sans DOM, avec des **tests de parité contre l'ancien `passwordGen.js`** (mêmes entrées, mêmes propriétés statistiques, mêmes tailles de jeux, mêmes entropies affichées).
5. `main` n'est pas touché pendant la refonte ; branche d'intégration `refonte`.

## Phases et lots

Phase 1 (salve, captures de l'outil d'origine, catalogue d'arbitrage visuel, spec avec tableau de parité) ; M0 socle ; M1 cœur ; M2 interface (sous-agents par écran) ; M3 image ; M4 ERP. Exécution par sous-agents Sonnet 5.5 avec brief autonome, conception et relecture par le fil principal, comme au 114.

## Salve du kickoff (une seule salve, un défaut par question)

1. **Nom et adresse dans l'ERP.** Défaut : « UnknownSecret », `/secret/`, raccourci `g s` (si la lettre est libre dans `lib/raccourcis.ts`).
2. **Logo.** Défaut : on garde le bouclier et le titre en dégradé indigo vers cyan comme marque, en attendant un logo que tu fournirais.
3. **Thème.** L'outil est sombre seul et verrouille Dark Reader. Défaut : clair et sombre comme Graphanet et MasqIP, le sombre restant le thème d'origine au plus près ; les couleurs porteuses de sens (paliers d'entropie, pommes, cartes vertes et jaunes) gardent leur teinte dans les deux thèmes.
4. **Accent.** Défaut : accent bleu système du socle pour les contrôles, l'indigo et le cyan restent la marque et les paliers ; arbitré par catalogue comme au 114.
5. **Polices Google.** Les quatre Noto servent à afficher tout l'Unicode sans « tofu ». Défaut : on les garde, mais embarquées dans l'outil (aucune requête vers Google), quitte à alourdir l'image.
6. **Clic d'inspection vers compart.com.** Défaut : on le garde tel quel (c'est une fonction), avec `noopener` ; rien d'autre ne sort du navigateur.
7. **unknownsecret.pages.dev.** Défaut : on n'y touche pas pendant la refonte, il sert de témoin ; son sort se décide à la fin.
8. **Les points de l'inventaire §6.** Défaut : je reproduis TOUT à l'identique, sauf tes deux bugs. Trois points où je te demande un oui ou un non explicite parce qu'ils touchent à la sécurité du mot de passe produit : (a) les « caractères interdits » ne s'appliquent pas au jeu standard (nom de paramètre différent entre l'appel et la fonction) : voulu ou à corriger ? (b) le mot de passe de test de la vérification Unicode est tiré avec `Math.random` : je passe à `crypto.getRandomValues` ? (c) le tirage `% max` a un biais de modulo infime : je passe au tirage par rejet ? Défaut pour a, b, c : je corrige, avec un test de repro, et rien d'autre ne change.
9. **Dépendances.** `wrangler2` (paquet tiers sans rapport avec Cloudflare) et `framer-motion` (importé nulle part) : défaut, retirés, ce ne sont pas des fonctions.
10. **Build en fichier unique (`single`).** Défaut : conservé.
11. **Le bug d'inspection.** Peux-tu décrire le symptôme en une phrase (ce que tu fais, ce qui se passe) ? Défaut : je le cherche moi-même sur l'outil d'origine et je te montre ce que je trouve avant de corriger.

## Salve du kickoff : réponses d'Arnaud (2026-12-02)

Sans réponse = défaut retenu : 1 (« UnknownSecret », `/secret/`, `g s` si libre), 3 (clair et sombre, couleurs porteuses de sens gardées), 4 (accent bleu système, arbitré par catalogue), 6 (compart.com gardé, `noopener`), 7 (pages.dev témoin, intouché), 10 (build `single` conservé).

2. **Logo** : fourni, `docs/marque/logo-unknownsecret.svg` (déplacé depuis `~/unknownsecret-logo-tmmp.svg`). Une empreinte digitale d'où s'échappent des caractères (`$ ฿ あ Ω ¥ θ # *`) et des étincelles, même dégradé orange `#D0672F` vers framboise `#C83756` que MasqIP, mot « UNKNOWNSECRET » et signature « PASSWORD GENERATOR » en gris `#3C3B3B`. Il remplace le bouclier et le titre en dégradé indigo vers cyan. À faire en M2 : extraire l'empreinte seule (en-tête, favicon, icône du rail ERP), mot en `currentColor` (illisible sur fond sombre).
5. **Polices** : oui, embarquées. Leur rôle (Arnaud) : « afficher le plus de caractères possibles ». Critère de choix : la couverture Unicode d'abord, le poids de l'image ensuite.
8. **Sécurité du mot de passe produit** :
   - (a) **À corriger** : les caractères interdits s'appliquent au jeu courant, quel qu'il soit, « de telle sorte qu'ils n'apparaissent jamais dans le mot de passe généré ». Lecture retenue : JAMAIS = y compris les caractères injectés par « Assurer la compatibilité » et « Garantir ASCII » (inventaire §6 point 2, côté exclusions seulement). Un caractère à la fois obligatoire et interdit reste le conflit affiché par l'interface (comportement d'origine).
   - (b) **`crypto.getRandomValues`** pour le mot de passe de test Unicode. Arnaud se souvenait d'un arbitrage possible : cherché le 2026-12-02 dans l'historique git (`-S Math.random`), les docs supprimés au commit `07a416c` et les mémoires de session, aucune trace. Donc crypto.
   - (c) **Tirage par rejet** à la place de `% max`.
9. **Dépendances** : `wrangler2` et `framer-motion` retirés.
11. **Bug d'inspection, symptôme donné par Arnaud** : en mode inspection, quand le texte défile (de droite à gauche), les caractères qui bougent sont recouverts par les mêmes caractères restés immobiles ; il y a des trous ; d'autres apparaissent hors champ. « Ça ne respecte pas du tout ce que c'est censé faire, tu peux totalement review cette partie » : **carte blanche sur la mise en oeuvre du mode inspection**, à fonctions égales (un caractère = une cible, agrandissement au survol, défilement automatique aux bords, infobulle U+XXXX, clic vers compart.com puis sortie du mode, espaces visibles).

Le reste de l'inventaire §6 (points 3, 4, 9 à 20) : reproduit à l'identique, question par question dans la spec si un point gêne.

## État

- [x] Kickoff (2026-12-02) : dépôt cloné dans `~/UnknownSecret`, branche `refonte`, inventaire de parité, ce fichier, salve posée
- [x] Phase 1 : salve répondue (2026-12-02), logo déposé dans `docs/marque/`
- [x] Phase 1 : captures et repro (2026-12-02) : 110 captures dans `docs/specs/parite/captures/`, écarts dans `captures.md`, bugs dans `bugs.md`. Bug 1 (inspection) : cause trouvée (texte peint deux fois par `.radiant-text` sur le parent et sur chaque caractère, cellules de largeur variable, `scale(2.5)` rogné, colonne qui s'élargit sous 1100 px), doublon vu sous Firefox seulement. **Bug 2 (points Firefox) NON reproduit sous Linux** (Chromium 149 et Firefox 151 identiques) : demander à Arnaud son OS et sa version de Firefox ; la correction prévue (masquage rendu par nos soins) le règle de toute façon. Constats : la copie est cassée à l'origine en contexte non sécurisé ; le build `single` d'origine laisse le worker à côté et fait page blanche sous Chromium en `file://`. Outillage : `~/UnknownSecret-wt/captures-outillage/`, worktree `~/UnknownSecret-wt/origine`
- [x] Phase 1 : spec `docs/specs/refonte.md` écrite (2026-12-02), 13 questions en §11 avec défauts, le chantier avance avec les défauts. Constat : `g s` est pris par `/stock` dans l'ERP, défaut `g u`
- [x] Phase 1 : catalogue arbitré par Arnaud le 2026-12-02 : **`A1 B1 C1 D1 E1`, tout comme l'origine**. Ses mots : « fais tout le catalogue comme l'origine, essaie de ne rien modifier à part les couleurs et le menu et le logo ». Règle pour tout M2 : disposition, formes, tailles, placements, animations et textes de l'origine sont reproduits au plus près (captures et CSS de `legacy/` font foi) ; seuls changent les couleurs (tokens du socle, clair et sombre, accent bleu), le menu (en-tête de la coquille) et le logo. Les seules réécritures permises restent le mode inspection (bug 1, carte blanche) et le masquage (bug 2). Catalogue : https://claude.ai/artifact/H7VgnAzsF2tG1fcHduPS4H
- [x] M0 socle (2026-12-02) : PR #2 mergée. Socle MasqIP, ancien code dans `legacy/` (oracle de parité, à retirer en fin de M2), `CLAUDE.md`, base `UNKNOWNSECRET_BASE`, ports 5187 (dev) et 5188 (e2e), `single` conservé, docker build et smoke OK, push ghcr non fait
- [x] M1 cœur (2026-12-02) : M1a (PR #3) et M1b (PR #4) mergées, 247 tests verts. Génération portée à l'identique de l'oracle puis C1, C2, C3 ; parité et comportements surprenants reproduits sans correction dans `src/core/PARITE.md` (10 points) et `src/core/PARITE-ETAT.md` (Q14 à Q25), à soumettre à Arnaud. Piège : `import * as z from "zod"` (l'export nommé `z` est `undefined` sous Vitest)
- [x] M2a coquille (2026-12-02) : PR #5 mergée, 284 tests et 17 e2e verts. Empreinte extraite (`docs/marque/logo-mark.svg`), en-tête (langue, thème, palette Ctrl+K, aide `?`, menu Code source, À propos réactivé, retour ERP), magasin Zustand `src/ui/store.ts` avec migration des anciennes clés, emplacements vides dans `src/ui/output|stats|presets|unicode-check|config|history/`, socle `src/ui/kit/`, pictogrammes `src/ui/icons.tsx`, polices Inter et quatre Noto par `unicode-range` (aucune en `single`, 489 Ko), client zxcvbn `src/ui/zxcvbn-client.ts` (Worker, repli sur le fil principal, aucun Worker en `single`). Raccourcis nus ajoutés par l'agent, à faire confirmer : `t` thème, `l` langue, `r` régénérer, `c` copier, `g c` et `g h` onglets. Vérifié : `crypto.getRandomValues` marche en `http://10.160.1.100:5187`. Non relancé : `docker:build` et `docker:smoke` depuis les polices
- [x] M2d (2026-12-02) : PR #6 mergée, 297 tests, 26 e2e. Statistiques, Bcrypt, Compatibilité, zxcvbn, vérification Unicode. Affichage provisoire du mot de passe dans `src/ui/output/provisional.tsx` (à supprimer par M2b), action `generate()` dans le magasin. `single` passé à 1,34 Mo, non rouvert en navigateur depuis (à faire en M2f). Piège : `pkill -f "vite --port N"` tue aussi le shell qui le lance
- [x] M2e (2026-12-02) : PR #7 mergée, 309 tests, 48 e2e. Préréglages (import, export, glisser-déposer, doublons, triple confirmation, Shift) et historique ; `recordCopy(password, entropy)` dans le magasin, `generate()` remet le drapeau de copie à zéro. Écart à reprendre en M2f : icônes Importer et Exporter inversées par rapport à l'origine (l'origine met la flèche vers le haut sur Importer)
- **Précision d'Arnaud (2026-12-02, pendant M2)** : « dans le caracter set la pomme et le pourcentage étaient minutieusement calculés, idem pour tous les boutons etc. Tu peux peut-être repasser par le style des boutons des configurations mais le reste garde tout pareil. » Lecture retenue (la mienne) : tailles, espacements, proportions, pommes, pourcentages et boutons sont repris à l'identique du CSS de `legacy/` ; seule latitude de forme : les pastilles des préréglages (« Configurations personnalisées » et « par défaut »). À lui faire confirmer si « boutons des configurations » visait autre chose
- [x] M2c configuration (2026-12-02) : PR #8 mergée, 319 tests, 83 e2e. Panneau transposé valeur par valeur depuis `legacy/` (tokens `--cfg-*`, variantes fidèles dans `src/ui/config/`), comparaison de boîtes origine contre refonte sans écart interne sur 19 états à 1440 et 390 px (script dans le scratchpad `fid/compare.mjs`, captures `~/UnknownSecret-wt/m2c-captures/`). Restes pour M2f : cadre du panneau plus étroit de 10 px (coquille), pictogramme « Configuration » en curseurs au lieu de l'engrenage, `store.resetConfig()` de M2a laisse le jeu à `null` alors que l'origine met `ascii` (le panneau appelle celle du cœur, correcte), police Inter au lieu du repli Liberation Sans de l'origine (largeurs de texte)
- [~] M2b (carte de sortie, jauge, inspection, masquage ; `feat/m2b-sortie`, worktree `~/UnknownSecret-wt/m2b`, port 5191) : sous-agent en cours, PR à relire et merger
- [ ] M2f parité visuelle contre les captures (y compris repasser M2a, M2d, M2e au crible « comme l'origine »), `single` en navigateur, retrait de `legacy/` · M3 image · M4 ERP (attend le numéro de chantier et la lettre du raccourci)
