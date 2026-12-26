# syntax=docker/dockerfile:1
# Build context is the repository root: docker build -f app/Dockerfile .
# Export the contract first with APP_URL=<application-origin> pnpm spec:export.

# FrankenPHP is PHP with Caddy built in, so the app serves HTTP itself.
FROM dunglas/frankenphp:1.13.2-php8.4.27-bookworm AS php-upstream

# Development headers stay in this stage.
FROM php-upstream AS php-extensions
RUN --mount=type=cache,id=zilfu-apt-cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,id=zilfu-apt-lists,target=/var/lib/apt/lists,sharing=locked \
    rm -f /etc/apt/apt.conf.d/docker-clean \
    && apt-get update && apt-get install -y --no-install-recommends \
        libfreetype6-dev libjpeg62-turbo-dev libpng-dev libwebp-dev \
        libpq-dev libzip-dev libicu-dev
# A separate step frees the apt cache lock, so other stages can install meanwhile.
RUN docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" \
        bcmath exif gd intl pcntl pdo_pgsql zip

FROM php-upstream AS php-base
RUN --mount=type=cache,id=zilfu-apt-cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,id=zilfu-apt-lists,target=/var/lib/apt/lists,sharing=locked \
    rm -f /etc/apt/apt.conf.d/docker-clean \
    && apt-get update && apt-get install -y --no-install-recommends \
        libfreetype6 libjpeg62-turbo libpng16-16 libwebp7 libpq5 libzip4 libicu72 \
    && apt-get purge -y --auto-remove $PHPIZE_DEPS \
    && rm -rf /usr/local/include/php /usr/src/php.tar.*
COPY --from=php-extensions /usr/local/lib/php/extensions/ /usr/local/lib/php/extensions/
COPY --from=php-extensions /usr/local/etc/php/conf.d/ /usr/local/etc/php/conf.d/
WORKDIR /workspace/app

FROM php-base AS dependencies
RUN --mount=type=cache,id=zilfu-apt-cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,id=zilfu-apt-lists,target=/var/lib/apt/lists,sharing=locked \
    apt-get update && apt-get install -y --no-install-recommends unzip
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
COPY app/composer.json app/composer.lock ./
RUN --mount=type=cache,id=zilfu-composer,target=/tmp/composer-cache,sharing=locked \
    COMPOSER_CACHE_DIR=/tmp/composer-cache composer install \
        --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --no-progress \
    && composer check-platform-reqs --no-dev

FROM node:24.21.0-bookworm-slim AS frontend
# The slim image has no CA bundle, and sentry-cli needs one.
RUN --mount=type=cache,id=zilfu-apt-cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,id=zilfu-apt-lists,target=/var/lib/apt/lists,sharing=locked \
    rm -f /etc/apt/apt.conf.d/docker-clean \
    && apt-get update && apt-get install -y --no-install-recommends ca-certificates
WORKDIR /workspace
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
COPY package.json ./
RUN corepack install
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY app/package.json ./app/package.json
COPY packages/design/package.json ./packages/design/package.json
COPY packages/telemetry/package.json ./packages/telemetry/package.json
RUN --mount=type=cache,id=zilfu-pnpm,target=/pnpm/store \
    pnpm --filter '{./app}...' install --frozen-lockfile --store-dir=/pnpm/store
COPY packages/design/src ./packages/design/src
COPY packages/design/tsconfig.json packages/design/vite.config.ts ./packages/design/
COPY packages/telemetry/src ./packages/telemetry/src
COPY packages/telemetry/consent.json ./packages/telemetry/consent.json
COPY app/resources/css ./app/resources/css
COPY app/resources/js ./app/resources/js
COPY app/resources/views ./app/resources/views
COPY app/resources/fonts ./app/resources/fonts
COPY app/vite.config.ts ./app/vite.config.ts
WORKDIR /workspace/app
ARG VITE_APP_NAME=Zilfu
ARG SENTRY_ORG=
ARG SENTRY_PROJECT=
# The build has no .git to read a release from, so CI passes the version.
ARG SENTRY_RELEASE=
# The Sentry token is only exposed to this step. Telemetry keys are read at runtime.
RUN --mount=type=secret,id=SENTRY_AUTH_TOKEN \
    --mount=type=bind,from=dependencies,source=/workspace/app/vendor/laravel/framework/src/Illuminate/Pagination/resources/views,target=/workspace/app/vendor/laravel/framework/src/Illuminate/Pagination/resources/views \
    SENTRY_AUTH_TOKEN="$(cat /run/secrets/SENTRY_AUTH_TOKEN 2>/dev/null || true)" pnpm build

FROM dependencies AS application-build
COPY packages/telemetry/consent.json /workspace/packages/telemetry/consent.json
COPY app/artisan ./artisan
COPY app/app ./app
COPY app/bootstrap ./bootstrap
COPY app/config ./config
COPY app/database ./database
COPY app/routes ./routes
RUN mkdir -p public storage/app/private storage/app/public storage/framework/cache/data \
        storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && composer dump-autoload --no-dev --optimize --no-interaction \
    && ln -s /workspace/app/storage/app/public public/storage
COPY app/resources/views ./resources/views
COPY app/public ./public
# Stop here when the contract was not exported first.
RUN test -s public/openapi.json
COPY --from=frontend /workspace/app/public/build ./public/build

FROM php-base AS runtime
ENV APP_ENV=production APP_DEBUG=false LOG_CHANNEL=stderr LOG_LEVEL=info
# Port 8080 needs no capability, and www-data must be able to write Caddy's state.
RUN setcap -r /usr/local/bin/frankenphp \
    && chown -R www-data:www-data /data/caddy /config/caddy
COPY app/docker/php-production.ini /usr/local/etc/php/conf.d/zz-production.ini
COPY app/docker/Caddyfile /etc/frankenphp/Caddyfile
COPY --from=application-build --chown=www-data:www-data /workspace/app ./
COPY --from=application-build /workspace/packages/telemetry/consent.json /workspace/packages/telemetry/consent.json
USER www-data
EXPOSE 8080
# The base image checks Caddy's admin API, which is off. Compose has its own check.
HEALTHCHECK NONE
CMD ["frankenphp", "run", "--config", "/etc/frankenphp/Caddyfile", "--adapter", "caddyfile"]
