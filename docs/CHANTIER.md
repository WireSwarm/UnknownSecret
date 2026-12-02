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

## État

- [x] Kickoff (2026-12-02) : dépôt cloné dans `~/UnknownSecret`, branche `refonte`, inventaire de parité, ce fichier, salve posée
- [ ] Phase 1 : réponses d'Arnaud à la salve
- [ ] Phase 1 : captures de l'outil d'origine (clair impossible, sombre ; chaque état de l'inventaire), repro des deux bugs
- [ ] Phase 1 : catalogue visuel, spec `docs/specs/refonte.md` avec tableau de parité
- [ ] M0 socle · M1 cœur · M2 interface · M3 image · M4 ERP
