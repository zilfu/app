<div align="center">

# Zilfu

**Open-source social media scheduler.**
Plan, publish and analyze posts across every platform, from the browser, the terminal or your AI agent.

[Website](https://zilfu.app)

[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
[![CI](https://github.com/zilfu/app/actions/workflows/app-ci.yml/badge.svg)](https://github.com/zilfu/app/actions/workflows/app-ci.yml)
[![npm @zilfu/cli](https://img.shields.io/npm/v/@zilfu/cli?label=%40zilfu%2Fcli)](https://www.npmjs.com/package/@zilfu/cli)
[![npm @zilfu/sdk](https://img.shields.io/npm/v/@zilfu/sdk?label=%40zilfu%2Fsdk)](https://www.npmjs.com/package/@zilfu/sdk)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-zilfu-app-b03faaa6/badge.svg)](https://www.tensorblock.co/mcp/servers/github-zilfu-app-b03faaa6)

<img src=".github/assets/calendar.jpg" alt="Zilfu content calendar" width="100%">

</div>

## Features

- **One composer, every network.** Write once, tweak per platform, preview how it lands. Threads, first comments, media and per-network limits handled for you.
- **Calendar and queue.** Drag posts around a month view, or let recurring posting slots fill the queue.
- **Analytics.** Daily snapshots of followers and post performance, engagement rates, CSV export and shareable public reports.
- **Unified inbox.** Comments from every account in one place, reply without leaving Zilfu.
- **Approvals.** Teams review posts before they go out, and clients approve them from a link, without an account.
- **Link in bio.** A themeable bio page per workspace, linked to your accounts.
- **Teams and workspaces.** A role for each person, in every workspace or only the ones you choose.
- **Built for automation.** REST API, TypeScript SDK, CLI, outbound webhooks and an MCP server for Claude, Cursor and other agents.

**Platforms:** Instagram · Threads · Facebook · TikTok · YouTube · LinkedIn · Pinterest · X

<table>
  <tr>
    <td width="50%"><img src=".github/assets/composer.jpg" alt="Post composer"></td>
    <td width="50%"><img src=".github/assets/analytics.jpg" alt="Analytics"></td>
  </tr>
  <tr>
    <td align="center"><b>Composer</b> · one post, per-platform previews</td>
    <td align="center"><b>Analytics</b> · post and audience metrics</td>
  </tr>
  <tr>
    <td width="50%"><img src=".github/assets/inbox.jpg" alt="Inbox"></td>
    <td width="50%"><img src=".github/assets/bio.jpg" alt="Link in bio"></td>
  </tr>
  <tr>
    <td align="center"><b>Inbox</b> · comments across accounts</td>
    <td align="center"><b>Link in bio</b> · themeable public page</td>
  </tr>
</table>

## Automate it

Every account gets an API key that works across the REST API, SDK, CLI and MCP server. Assistants and the CLI can also sign in through the browser.

**CLI**

```bash
npm i -g @zilfu/cli
zilfu login
zilfu posts create --space 1 --account 12 --text "Hello from the terminal" --at 2026-12-24T09:00:00Z
```

**SDK**

```bash
npm i @zilfu/sdk
```

**MCP.** Point Claude, ChatGPT, Claude Code, Cursor or any MCP client at `https://<your-host>/mcp/social-media` and approve it in the browser to list accounts, draft posts and manage posting slots from a conversation.

**REST API.** Documented with [Scramble](https://scramble.dedoc.co): browse it at `/docs/api`, export the OpenAPI spec with `pnpm spec:export`.

## Self-host it

Run Zilfu on your own server with Docker Compose, with every feature and no limits. The [self-hosting guide](https://zilfu.app/docs/self-hosting) covers the setup, the settings, upgrades and backups.

## Repository

| Path                  | What                             |
| --------------------- | -------------------------------- |
| `app/`                | Laravel + Inertia/React app      |
| `landing/`            | Marketing site (React Router)    |
| `packages/sdk/`       | `@zilfu/sdk` TypeScript SDK      |
| `packages/cli/`       | `@zilfu/cli` command-line client |
| `packages/design/`    | `@zilfu/design` design system    |
| `packages/telemetry/` | Shared telemetry helpers         |

## License

[AGPL-3.0](LICENSE). You can use, modify and self-host Zilfu freely; if you run a modified version as a network service, you must publish your changes under the same license.
