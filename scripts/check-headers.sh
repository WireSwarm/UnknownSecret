#!/usr/bin/env bash
# Rôle : check:headers, vérifie le header "// Rôle :" en tête de chaque .ts et .tsx source.
set -uo pipefail
fail=0
while IFS= read -r f; do
  head -n 2 "$f" | grep -q "// Rôle :" || { echo "header manquant : $f"; fail=1; }
done < <(find src e2e scripts -type f \( -name '*.ts' -o -name '*.tsx' \) \
  ! -name '*.test.ts' ! -name '*.gen.ts' ! -path '*/node_modules/*')
exit $fail
