---
title: Connect an assistant
description: Connect Claude, ChatGPT, Claude Code, Codex, Cursor, VS Code, Gemini CLI, or any MCP client to Zilfu.
section: AI agents
order: 510
updated_at: 2026-12-26
---

Every assistant connects to the same address:

```
https://app.zilfu.app/mcp/social-media
```

You add the address, sign in to Zilfu in the browser, and approve the assistant. There is no key to copy.

You need a Zilfu account with an active plan or trial. The same steps, with the address filled in, are in [Settings → AI agents](/settings/ai-agents).

## Claude (web, desktop, and mobile)

1. In Claude, open **Settings → Connectors → Add custom connector**.
2. Paste `https://app.zilfu.app/mcp/social-media` and add it. Leave the OAuth fields empty.
3. Choose **Connect**, sign in to Zilfu if asked, and approve the request.

On a Team or Enterprise plan, an owner adds it first, in the organization's settings.

## ChatGPT

Do this in ChatGPT on the web.

1. Open **Plugins**, choose the plus, then **Add custom MCP server**.
2. Name it Zilfu, paste `https://app.zilfu.app/mcp/social-media`, and keep **OAuth**.
3. Create it and install it.
4. Sign in to Zilfu if asked, and approve the request.

If you can't see **Add custom MCP server**, your ChatGPT plan or workspace may not allow it.

## Claude Code

Run this in your terminal:

```bash
claude mcp add --transport http zilfu https://app.zilfu.app/mcp/social-media
claude mcp login zilfu
```

Approve the request in the browser. Then start `claude` and type `/mcp`. You should see `zilfu` in the list.

## Codex

Run this in your terminal, and approve the request in the browser:

```bash
codex mcp add zilfu --url https://app.zilfu.app/mcp/social-media
```

To sign in again later, run `codex mcp login zilfu`.

## Cursor

Add this to `~/.cursor/mcp.json`, or to `.cursor/mcp.json` for one project:

```json
{
  "mcpServers": {
    "zilfu": {
      "url": "https://app.zilfu.app/mcp/social-media"
    }
  }
}
```

Sign in when Cursor asks, and approve the request.

## VS Code and Copilot

Add this to `.vscode/mcp.json`. The top-level key is `servers`, not `mcpServers`:

```json
{
  "servers": {
    "zilfu": {
      "type": "http",
      "url": "https://app.zilfu.app/mcp/social-media"
    }
  }
}
```

Start the server, allow the sign-in, and approve the request.

## Gemini CLI

Run this in your terminal:

```bash
gemini mcp add --transport http zilfu https://app.zilfu.app/mcp/social-media
```

Then start `gemini`, type `/mcp auth zilfu`, and approve the request.

## Warp

Open **Settings → AI → MCP Servers → Add** and paste this. Warp opens the browser so you can approve the request:

```json
{
  "zilfu": {
    "url": "https://app.zilfu.app/mcp/social-media"
  }
}
```

## Windsurf, Amp, and other clients

Try the address on its own first. If the client opens the browser, sign in and approve the request.

If it doesn't, or if it only supports local (`stdio`) servers, run Zilfu through the `mcp-remote` program. It opens the browser for the client. You need Node.js:

```json
{
  "mcpServers": {
    "zilfu": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://app.zilfu.app/mcp/social-media"]
    }
  }
}
```

A website other than Claude, ChatGPT, Cursor, and VS Code can't sign in through the browser yet. Use a key instead.

## Use a key instead

Some clients can't open a browser, such as an agent on a server. Give those your API key:

1. Open [Settings → REST APIs](/settings/api) and copy the key.
2. In the client, add the header `Authorization: Bearer YOUR_KEY` next to the address.

> Treat the key like a password. Anyone who has it can act as you in every workspace. If it leaks, choose **Rotate** on the same screen to replace it at once.

Clients you connected with a key before keep working. To move one to the browser sign-in, remove it from the client and add it again with the steps above.

## Disconnect an assistant

Open [Settings → AI agents](/settings/ai-agents). **Connected assistants** lists everything you approved in the browser, and when each was last used. Choose **Disconnect** and it loses access right away.

Clients that use your API key are not in the list. To stop those, rotate the key.

## Check that it works

Ask the assistant:

> List my Zilfu workspaces.

It should reply with the workspaces in your account. Then try one of the [example prompts](/docs/mcp-prompts).

## Fix a connection problem

| What you see                      | What to do                                                                                                        |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `401 Unauthorized`                | Sign in again from the client. If it uses a key, copy the current one from [Settings → REST APIs](/settings/api). |
| `402`, or "Choose a plan"         | The account has no active plan or trial. See [Plans and billing](/docs/billing).                                  |
| `404`, or the connector won't add | Check that the address starts with `app.zilfu.app` and has no slash at the end.                                   |
| "Not a permitted redirect domain" | The client is a website Zilfu doesn't know. [Use a key](#use-a-key-instead).                                      |
| Tools don't appear                | Restart the client after editing its settings.                                                                    |
| The assistant doesn't use Zilfu   | Allow tool use in that conversation. Some clients ask every time.                                                 |
| "Space not found"                 | The assistant guessed an ID. Ask it to list your workspaces first. Zilfu's tools call a workspace a "space".      |
