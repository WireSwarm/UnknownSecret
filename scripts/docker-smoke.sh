#!/usr/bin/env bash
# Rôle : docker:smoke, lance l'image construite et vérifie l'index, un asset sous /secret/, le cache, le 404 et le non-root.
# Contrainte : avant le push ; une image qui ne sert pas son index sous le bon préfixe ne mérite pas de tag.
set -euo pipefail

IMAGE="${IMAGE:-ghcr.io/wireswarm/unknownsecret}"
SHA="${GITHUB_SHA:-$(git rev-parse HEAD)}"
NOM="unknownsecret-smoke-$$"
PORT="${SMOKE_PORT:-18080}"

docker run -d --rm --name "$NOM" --read-only --tmpfs /tmp --cap-drop ALL \
  -p "127.0.0.1:${PORT}:8080" "${IMAGE}:${SHA}" >/dev/null
trap 'docker rm -f "$NOM" >/dev/null 2>&1 || true' EXIT

for _ in $(seq 1 30); do
  curl -fs "http://127.0.0.1:${PORT}/" >/dev/null && break
  sleep 0.5
done

index=$(curl -fs "http://127.0.0.1:${PORT}/") || { echo "smoke : l'index ne répond pas" >&2; exit 1; }
# Le build doit pointer ses assets sous le préfixe de l'ERP, que Caddy ERP retire avant de nous parler.
asset=$(grep -oE '/secret/assets/[^"]+\.js' <<<"$index" | head -1)
[[ -n "$asset" ]] || { echo "smoke : l'index ne référence aucun asset sous /secret/assets/" >&2; exit 1; }
curl -fs -o /dev/null "http://127.0.0.1:${PORT}${asset#/secret}" \
  || { echo "smoke : ${asset} introuvable une fois le préfixe retiré" >&2; exit 1; }
cache=$(curl -fsI "http://127.0.0.1:${PORT}${asset#/secret}" | tr -d '\r' | grep -i '^cache-control:' || true)
grep -q immutable <<<"$cache" || { echo "smoke : asset haché sans cache immutable" >&2; exit 1; }
code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}/nexiste-pas")
[[ "$code" == "404" ]] || { echo "smoke : chemin inconnu en ${code}, 404 attendu" >&2; exit 1; }
uid=$(docker exec "$NOM" id -u)
[[ "$uid" == "1000" ]] || { echo "smoke : le conteneur tourne en uid ${uid}, 1000 attendu" >&2; exit 1; }

echo "smoke : index, ${asset}, 404 et uid 1000 OK sur ${IMAGE}:${SHA}"
