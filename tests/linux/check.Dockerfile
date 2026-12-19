ARG DISTRO=debian:13-slim
FROM node:22-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 AS cache
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev --ignore-scripts --no-audit --no-fund --cache=/npm-cache

FROM ${DISTRO} AS verify
WORKDIR /tmp
USER 1000:1000
RUN --network=none mkdir /tmp/magnum-opus
WORKDIR /tmp/magnum-opus
ENV HOME=/tmp PATH="/opt/node/bin:/usr/bin:/bin" OFFLINE=1
COPY --from=cache --chown=1000:1000 /npm-cache /tmp/npm-cache
COPY --chown=1000:1000 package.json package-lock.json ./
COPY --chown=1000:1000 tools/ tools/
COPY --chown=1000:1000 src/ src/
COPY --chown=1000:1000 tests/ tests/
RUN --mount=from=cache,source=/usr/local,target=/opt/node --network=none \
    npm ci --offline --include=dev --ignore-scripts --no-audit --no-fund --cache=/tmp/npm-cache && \
    npm run test:ci -- --linux && \
    node -p "JSON.stringify({node:process.version, arch:process.arch, os:require('node:fs').readFileSync('/etc/os-release','utf8')})" > /tmp/result.json

FROM scratch AS result
COPY --from=verify /tmp/result.json /result.json
