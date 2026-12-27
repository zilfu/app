---
title: Self-hosting
description: Run Zilfu on your own server with Docker. Covers the setup, all settings, upgrades, and backups.
section: Self-hosting
order: 800
updated_at: 2026-12-27
---

Zilfu is open source, so you can run it on your own server for free. You get every feature, with no limits.

This guide is for people who have used a terminal and Docker before. If you would rather not run a server, use [zilfu.app](https://zilfu.app).

## Before you start

You need:

- **A Linux server** with an Intel or AMD processor, at least 2 GB of memory, and [Docker](https://docs.docker.com/engine/install/). ARM servers do not work.
- **A domain name** that points to the server, such as `social.example.com`. Ports 80 and 443 must be open.
- **Your own developer app for each network.** This takes the most time, because some networks review your app first. See [Connect networks](/docs/self-hosting-networks).

## Install

### 1. Download Zilfu

```bash
mkdir zilfu && cd zilfu
curl -fsSLO https://raw.githubusercontent.com/zilfu/app/main/docker-compose.yml
```

Run every other command on this page in this folder.

### 2. Create your settings

Replace the address with your own, then run this **once**. It creates a file named `.env` with two new secrets:

```bash
cat > .env <<EOF
APP_URL=https://social.example.com
APP_KEY=base64:$(openssl rand -base64 32)
DB_PASSWORD=$(openssl rand -hex 24)
COMPOSE_PROFILES=https
EOF
```

> Keep a copy of `.env` in a safe place, and never change `APP_KEY`. Without it, Zilfu cannot read the connections to your social accounts.

### 3. Start it

```bash
docker compose up -d
```

The first start takes a few minutes. Zilfu creates the database and gets an HTTPS certificate for your domain.

### 4. Create your account

Open your address followed by `/signup`, and sign up **right away**. The first person to sign up becomes the administrator. After that, sign-up closes, and other people can only join when you [invite them](/docs/team#invite-someone).

Next, [set up email](#email) and [connect your first network](/docs/self-hosting-networks).

## Settings

All settings go in `.env`, one on each line. After a change, run `docker compose up -d` again.

| Setting            | What it does                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------- |
| `APP_URL`          | The public address, with `https://` and without a slash at the end                                |
| `APP_KEY`          | Protects the connections to your social accounts. Never change it                                 |
| `DB_PASSWORD`      | The password of the database. It is set on the first start, so do not change it later             |
| `COMPOSE_PROFILES` | `https` gets a certificate for you. Leave it out if you [use your own proxy](#use-your-own-proxy) |
| `ZILFU_VERSION`    | The version to run, without the `v`. Leave it out to get the newest one                           |

### Email

Zilfu sends email for invitations, forgotten passwords, and failed posts. You need an account with an email provider:

```bash
MAIL_MAILER=smtp
MAIL_HOST=smtp.example.com
MAIL_PORT=587
MAIL_USERNAME=your-user
MAIL_PASSWORD=your-password
MAIL_FROM_ADDRESS=zilfu@example.com
MAIL_FROM_NAME=Zilfu
```

Until you set this, nothing is sent. You can read the emails, and copy the links in them, with `docker compose logs worker`.

### Images and videos

Zilfu keeps them on your server. You do not have to set anything.

To keep them in an S3-compatible bucket instead, such as Cloudflare R2 or Amazon S3, add:

```bash
MEDIA_DISK=s3
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_DEFAULT_REGION=auto
AWS_BUCKET=zilfu-media
AWS_ENDPOINT=https://your-account.r2.cloudflarestorage.com
AWS_URL=https://media.example.com
```

- `AWS_URL` is the public address of the files. Networks download your images and videos from there.
- The bucket must allow `GET` and `PUT` requests from your Zilfu address, with the `Content-Type` header. Your provider calls this CORS.
- Use the bucket only for Zilfu, because Zilfu deletes files it no longer needs.

Choose before you add posts. Zilfu does not move files from one place to the other.

### Use your own proxy

If a proxy such as nginx or Traefik already handles HTTPS on your server, leave out `COMPOSE_PROFILES` and point the proxy to `127.0.0.1:8080`. To use another port, set `HTTP_PORT`.

The proxy must pass on the `Host`, `X-Forwarded-For`, and `X-Forwarded-Proto` headers, and allow uploads of up to 2 GB.

### Extras

| Setting                                    | What it adds                                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Sign in with Google. The redirect address is your address followed by `/auth/google/callback`                       |
| `ANTHROPIC_API_KEY`                        | The assistant inside Zilfu. Turn it on at `/backoffice/flags` as well. For OpenAI or Gemini, also set `AI_PROVIDER` |

The settings of each network are in [Connect networks](/docs/self-hosting-networks). To turn a network off without removing its settings, open `/backoffice/platforms`. You can still turn it on for one person, for example to test it first: open that person in `/backoffice/users`. Less common ones are in [`.env.example`](https://github.com/zilfu/app/blob/main/app/.env.example).

## Upgrade

[Back up](#back-up) first, then run:

```bash
curl -fsSLO https://raw.githubusercontent.com/zilfu/app/main/docker-compose.yml
docker compose pull
docker compose up -d
```

If you set `ZILFU_VERSION`, change it first. The [releases page](https://github.com/zilfu/app/releases) lists what is new. Posts that become due during the upgrade go out right after it.

## Back up

Save the database and the files, and keep them on another machine together with your `.env`:

```bash
docker compose exec -T postgres pg_dump -U zilfu -Fc zilfu > zilfu.dump
docker compose exec -T app tar -cC storage/app . > zilfu-files.tar
```

If you use a bucket, back that up too.

To restore, put `docker-compose.yml`, `.env`, and the two files in a folder named `zilfu` on a new server with Docker. Stop the old server first, or your posts go out twice. Then run:

```bash
docker compose up -d --wait postgres
docker compose exec -T postgres pg_restore -U zilfu -d zilfu < zilfu.dump
docker compose run --rm -T --no-deps app tar -xC storage/app < zilfu-files.tar
docker compose up -d
```

## Find a problem

`docker compose ps -a` shows every part of Zilfu. All of them should be running, except `setup`, which stops when it is done. To read the messages of one part, such as `publisher`, run `docker compose logs --tail 100 publisher`.

| What you see                        | What to check                                                                                |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| The page does not open              | The messages of `setup` and `app`                                                            |
| The browser warns about the address | Your domain points to the server, and ports 80 and 443 are open. See the messages of `https` |
| Posts stay **Scheduled**            | The messages of `scheduler` and `publisher`                                                  |
| No email arrives                    | Your [email settings](#email), and the messages of `worker`                                  |
| You cannot choose a network         | It says **Available** at `/backoffice/platforms`. If not, that page shows why                |
| A network cannot load your image    | Your address opens from outside your own network                                             |

For automatic checks, use your address followed by `/api/health`. It answers `200` when the app and the database work.

Still stuck? Open an [issue on GitHub](https://github.com/zilfu/app/issues).

## Use the API, CLI, and assistants

They work the same way, with your own address:

| Tool                                                 | Address                                       |
| ---------------------------------------------------- | --------------------------------------------- |
| [API](/docs/api-quickstart)                          | `https://social.example.com/api`              |
| [SDK](/docs/sdk#use-your-own-server)                 | Set `baseUrl` to the API address              |
| [CLI](/docs/cli-getting-started#use-your-own-server) | Add `--base-url` when you sign in             |
| [AI assistants](/docs/mcp-connecting)                | `https://social.example.com/mcp/social-media` |

## License

Zilfu uses the [AGPL-3.0 license](https://github.com/zilfu/app/blob/main/LICENSE). If you change the code and let others use it over the internet, you must share your changes with them.
