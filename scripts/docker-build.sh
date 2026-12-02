#!/usr/bin/env bash
# Rôle : docker:build, construit l'image statique servie par l'ERP sous /secret/, taguée SHA.
set -euo pipefail

IMAGE="${IMAGE:-ghcr.io/wireswarm/unknownsecret}"
SHA="${GITHUB_SHA:-$(git rev-parse HEAD)}"

# Liens de build : transmis seulement s'ils sont définis (même vides : vide = aucun lien) ; sinon le défaut du Dockerfile.
LIENS=()
[[ -n "${UNKNOWNSECRET_LIEN_ERP+x}" ]] && LIENS+=(--build-arg "UNKNOWNSECRET_LIEN_ERP=${UNKNOWNSECRET_LIEN_ERP}")

# `dev` = tag mouvant local ; le tag SHA est le seul poussé, l'ERP le référence par UNKNOWNSECRET_TAG.
docker build \
  --build-arg "GIT_SHA=${SHA}" \
  "${LIENS[@]}" \
  --tag "${IMAGE}:${SHA}" \
  --tag "${IMAGE}:dev" \
  .

echo "built ${IMAGE}:${SHA}"
