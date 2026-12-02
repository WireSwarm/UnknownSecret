# Rôle : image de UnknownSecret derrière l'ERP, fichiers statiques seuls (chantier UnknownSecret).
# Contrainte : la base `/secret/` est un paramètre de BUILD (vite.config.ts) : une image = un préfixe.
# Aucun serveur applicatif, aucune base, aucun volume, aucun secret : Caddy sert `dist/` et rien d'autre.

# --- build : install figé, puis vite build sous le préfixe de l'ERP -----------
FROM oven/bun:1.3.14-slim AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
ARG UNKNOWNSECRET_BASE=/secret/
# Image pour l'ERP par défaut ; instance publique : --build-arg UNKNOWNSECRET_BASE=/ (UNKNOWNSECRET_LIEN_ERP vide = aucun bouton).
ARG UNKNOWNSECRET_LIEN_ERP=
RUN UNKNOWNSECRET_BASE=${UNKNOWNSECRET_BASE} UNKNOWNSECRET_LIEN_ERP=${UNKNOWNSECRET_LIEN_ERP} bun run build

# --- runtime : Caddy en fichier statique, non-root, port non privilégié --------
FROM caddy:2.11-alpine AS runtime
ARG GIT_SHA=unknown
# image.source rattache le package au dépôt sur ghcr (visibilité privée héritée).
LABEL org.opencontainers.image.title="unknownsecret" \
      org.opencontainers.image.description="Générateur de mots de passe UTF-8, SPA statique servie sous /secret/ de l'ERP" \
      org.opencontainers.image.source="https://github.com/WireSwarm/UnknownSecret" \
      org.opencontainers.image.revision="${GIT_SHA}" \
      org.opencontainers.image.version="${GIT_SHA}"
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
# XDG : Caddy écrit son autosave et ses données ici, en tmpfs côté compose (rootfs read_only).
ENV XDG_CONFIG_HOME=/tmp/config XDG_DATA_HOME=/tmp/data
USER 1000:1000
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=3 CMD wget -qO /dev/null http://127.0.0.1:8080/ || exit 1
