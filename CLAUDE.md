# CLAUDE.md, UnknownSecret (générateur de mots de passe UTF-8)

## Projet
Générateur de mots de passe à support UTF-8 complet : jeux de caractères emboîtés, mode par octets, entropie et paliers de force, zxcvbn, inspection de caractères, préréglages, vérification de compatibilité Unicode, historique de session. Refonte (chantier à numéroter côté ERP) sur le socle de Graphanet et MasqIP, puis intégration à l'ERP. Mémoire du chantier : `docs/CHANTIER.md` ; spec : `docs/specs/refonte.md` ; inventaire de parité de `origin/main` : `docs/specs/parite/`.
- Langues : docs et commentaires = FR. Code, identifiants, commits = EN. Interface = FR par défaut, EN disponible.
- Tutoiement : tu tutoies Arnaud. **Un seul tiret : `-`**, jamais de cadratin (imposé par `check:tirets`).
- **Règle d'or : on ne retire aucune feature de `origin/main`** (référence `1c6a2d4`, v1.0.2). On restyle, on ne simplifie pas. Une fonction qui pose problème = une question à Arnaud, et elle reste en attendant. Les seuls écarts décidés sont listés dans `docs/CHANTIER.md` (réponses à la salve).
- **Parité figée** : l'oracle `legacy/` (ancien code) a été retiré le 2026-12-02. Ses sorties sont figées dans `src/core/__fixtures__/parite-*.json` (générées une fois depuis l'origine, `origin/main`, v1.0.2, `1c6a2d4`) ; les tests de parité du cœur comparent à ces fixtures, on ne les réécrit pas à la main. Le code d'origine reste lisible via git (`1c6a2d4`).
- Outil statique : aucun serveur, aucun compte, aucune donnée hors du navigateur. Seule sortie vers un tiers : le clic d'inspection vers compart.com, gardé (avec `noopener`). Aucun `fetch` vers l'ERP. Rien ne suppose qu'on tourne sous l'ERP (base par `UNKNOWNSECRET_BASE`).
- Déploiement d'origine : Cloudflare Pages (`wrangler.toml`, devDependency `wrangler`), intouché pendant la refonte.

## Stack
Bun, Vite 8, React 19, TypeScript strict, Tailwind 4 (`@theme`), Zustand, Zod, Biome, Vitest, Playwright. Les pins de `package.json` font foi (identiques à MasqIP). Gardés de l'ancien outil : `zxcvbn` (estimation de force), `vite-plugin-singlefile` (build `single` en fichier unique, c'est une fonction). Toute dépendance nouvelle = 1 ligne de justification dans la PR.

## Commandes
- `bun run dev` (port 5187) · `build` · `single` · `check` · `test` · `e2e` (port 5188) · `docker:build|smoke|push`.
- `check` = biome ci + tsc + check:headers + check:tirets : DOIT passer avant tout commit.
- Build sous l'ERP : `UNKNOWNSECRET_BASE=/secret/ bun run build`. Lien de retour vers l'ERP : `UNKNOWNSECRET_LIEN_ERP` (vide = aucun bouton).
- Build en fichier unique : `bun run single` produit un `dist/index.html` autonome (chemins relatifs, tout inline).
- Ports : jamais 5173, 5174, 5176, 5180, 5183, 5184, 5185, 5186. Ouvre l'outil en `http://10.160.1.100:5187` (contexte non sécurisé : `navigator.clipboard` et `crypto.subtle` manquent ; `crypto.getRandomValues` reste disponible, à vérifier).

## Interdits
- npm / npx / yarn / pnpm (`bunx` permis). `git push --force`. Tout push sur `main`, `preprod`, `dev` (ils redéploient les sites d'origine) : on merge par PR dans `refonte`.
- Valeur de style brute (hex, px arbitraire) dans un composant : tokens de `src/app/styles.css`.
- Écrire à la main un type qui existe via `z.infer`. Un secret ou un token dans le code.
- Polices ou ressources chargées depuis un tiers (aucune requête vers Google).

## Frontières d'import
- `src/core` n'importe ni React ni `src/ui` ni `src/app` ; se teste sans DOM. Les tests de parité lisent leurs fixtures figées (`src/core/__fixtures__/`), plus aucun ancien code.
- `src/ui` importe `src/core`. `src/app` importe les deux.

## Conventions
- 1re ligne de tout .ts/.tsx source : `// Rôle : <une phrase>` (2e ligne optionnelle `// Contrainte :`). Tests `*.test.ts` à côté du fichier. Bug = test de repro d'abord. Un e2e par lot.
- Interface en FR au tutoiement, pictogrammes maison, clés de stockage préfixées `unknownsecret.` pour les nouvelles clés (les clés de l'ancien outil se reprennent explicitement en M1 et M2).
- Écriture de fichier en shell : `cat` + heredoc.

## Process
Branche d'intégration `refonte` ; un lot = une branche `feat/m<n>-<slug>`, une PR vers `refonte`. Commits conventionnels en EN. Minutes CI GitHub peu fiables : `check`, `test`, `e2e` en local avant tout merge. Fin de session : cocher `## État` de `docs/CHANTIER.md`.
