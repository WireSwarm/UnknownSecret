#!/usr/bin/env bash
# Rôle : check:tirets, refuse tout tiret autre que le trait d'union `-` dans les fichiers versionnés.
# Contrainte : repris de l'ERP (un cadratin signe une écriture par IA, personne ne relit 11 000
# occurrences). Tourne sur `git ls-files` : ce qui n'est pas versionné ne le regarde pas. Bash 3.2 ok.
set -uo pipefail

# U+2010 à U+2015 et U+2212, en octets : ce fichier est lui-même scanné par sa propre boucle.
INTERDITS=$(printf '\xe2\x80\x90\xe2\x80\x91\xe2\x80\x92\xe2\x80\x93\xe2\x80\x94\xe2\x80\x95\xe2\x88\x92')

# Les inventaires de parité et la fixture i18n figée citent les libellés d'origine (cadratins compris) : exclus.
trouve=$(git ls-files -z -- \
  ':!:bun.lock' ':!:*.gen.ts' ':!:*.png' ':!:*.svg' ':!:docs/specs/parite/*' ':!:docs/marque/*' ':!:src/core/__fixtures__/parite-i18n.json' \
  | xargs -0 grep -nI "[$INTERDITS]" 2>/dev/null)

if [ -n "$trouve" ]; then
  printf '%s\n' "$trouve" | head -20
  total=$(printf '%s\n' "$trouve" | wc -l | tr -d ' ')
  printf '\n%s tiret(s) interdit(s). Seul le trait d'\''union `-` est accepté : virgule, deux-points,\n' "$total"
  printf 'point, parenthèses, ou reformuler. Jamais `--`.\n'
  exit 1
fi

echo "tirets : aucun cadratin, aucun demi-cadratin"
