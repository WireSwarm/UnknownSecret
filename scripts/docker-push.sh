#!/usr/bin/env bash
# Rôle : docker:push, pousse l'image taguée SHA sur ghcr.io privé ; l'ERP la tire par UNKNOWNSECRET_TAG.
set -euo pipefail

IMAGE="${IMAGE:-ghcr.io/wireswarm/unknownsecret}"
SHA="${GITHUB_SHA:-$(git rev-parse HEAD)}"
: "${GITHUB_TOKEN:?GITHUB_TOKEN requis (scope packages:write), posé par le workflow, ou PAT en local}"
GH_USER="${GITHUB_ACTOR:-WireSwarm}"

echo "${GITHUB_TOKEN}" | docker login ghcr.io --username "${GH_USER}" --password-stdin
docker push "${IMAGE}:${SHA}"

echo "pushed ${IMAGE}:${SHA}"
