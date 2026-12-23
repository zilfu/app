# syntax=docker/dockerfile:1
# Static Storybook of the design system, served at design.zilfu.app.
# Build from the repository root: docker build -f packages/design/Dockerfile -t zilfu-design .

FROM node:24.21.0-bookworm-slim AS build
WORKDIR /workspace
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable

# Use the exact pnpm version declared by the root packageManager field.
COPY package.json ./
RUN corepack install

# Only the design package is installed. Source edits do not reinstall dependencies.
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/design/package.json ./packages/design/package.json
RUN --mount=type=cache,id=zilfu-pnpm,target=/pnpm/store \
    pnpm --filter @zilfu/design... install --frozen-lockfile --store-dir=/pnpm/store

COPY packages/design/.storybook ./packages/design/.storybook
COPY packages/design/src ./packages/design/src
COPY packages/design/stories ./packages/design/stories
COPY packages/design/tsconfig.json packages/design/vite.config.ts ./packages/design/
WORKDIR /workspace/packages/design
RUN STORYBOOK_DISABLE_TELEMETRY=1 pnpm build-storybook --output-dir /storybook

# Same Caddy as production ingress. Only static files, no Node at runtime.
FROM caddy:2.11.7-alpine AS runtime
COPY packages/design/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /storybook /srv
USER nobody
EXPOSE 8080
