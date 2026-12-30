---
title: "How to Schedule Social Media Posts With Claude Code"
excerpt: "Give Claude Code a social media CLI and it can turn a changelog into drafts and schedule them. The setup, the prompts, and how to stay in control."
related:
  - social-media-automation-tools
  - social-media-scheduling-api
  - social-media-approval-tool
category: Guide
published_at: 2026-12-22
updated_at: 2026-12-30
read_minutes: 8
author:
  name: Maria
  title: Content Lead
  bio: Maria is the Content Lead at Zilfu, writing about social media scheduling, timing, and strategy.
funnel:
  - landing.agents
  - landing.features.approvals
  - landing.features.ai-assistant
faq:
  - q: Can Claude Code post to social media?
    a: "Not by itself. Claude Code can run commands and connect to MCP servers, so it needs a tool that is signed in to your social accounts. With a scheduling tool that has a command line app or an MCP server, it can write drafts, schedule posts and read results."
  - q: What is a social media CLI for AI agents?
    a: "It is a command line app that an AI agent can run to work with your social accounts. A good one can print JSON, returns clear error codes, and has documentation that an agent can read. Zilfu's is called `@zilfu/cli` and has 16 commands."
  - q: Should I use MCP or a CLI with Claude Code?
    a: "Both work. The CLI is a good choice when Claude Code already works in a terminal with your files, or when you also want to use the commands in scripts. MCP has no app to install and can do more in Zilfu, such as editing a post or retrying one that failed."
  - q: How do I stop an AI agent from publishing without my approval?
    a: "Give it an account that is not allowed to publish. In Zilfu, sign the agent in as a team member with the **Creator** role. Everything it creates then waits for approval, whatever the prompt says. Instructions and permission rules in Claude Code help too, but they are not a hard limit."
  - q: Does my computer have to be on when the post goes out?
    a: "No. Claude Code only creates the post. Once it is scheduled, the scheduling tool holds it and publishes it at the right time."
  - q: Does this work with Codex or Cursor?
    a: "Yes. The CLI works with any agent that can run terminal commands. The MCP server works with Codex, Cursor, VS Code, Gemini CLI and others. The permission settings in this guide are only for Claude Code."
---

To schedule social media posts with Claude Code, give it a tool that is connected to your accounts. The quickest way is a command line app: install it, sign in once, and ask Claude Code to write and schedule the posts. The tool publishes them at the right time, even when your computer is off.

This guide uses the Zilfu CLI, which we make. It covers the setup, prompts you can copy, and the part that matters most: making sure that nothing goes live before you have read it.

> **Key takeaways**
>
> - Claude Code cannot post by itself. It needs a CLI or an MCP server that is signed in to your accounts.
> - Ask for drafts first. Without a time or `--draft`, a new post goes out at once.
> - A prompt is not a safety limit. An account that cannot publish is.
> - Claude Code is most useful when the source is already in your files: a changelog, a blog post, release notes.

## Why use Claude Code for social posts?

A chat assistant only knows what you paste. Claude Code can read your files. If you have just shipped something, the facts are already in the changelog, the pull request and the docs, so it can write from those and not from a summary you typed.

It can also do the boring part: writing one version for each network, turning "Thursday morning" into a date, uploading the image and scheduling everything.

It is a poor fit when posts need a photo you have not taken yet, or a personal story only you can tell. In those cases, write the post yourself.

## Set up the CLI

You need [Node.js 24 or newer](https://nodejs.org/), and a Zilfu account with at least one connected social account. The [free trial](/pricing) is enough to try this.

```bash
npm install -g @zilfu/cli
zilfu login --web
```

Your browser opens so you can approve the sign-in. Then check that you can see your workspace, which the CLI calls a space, and your accounts:

```bash
zilfu spaces list
zilfu accounts list --space 1
```

```
id  social     display_name  handler  is_active
--  ---------  ------------  -------  ---------
1   linkedin   Acme          acme     true
2   threads    Acme          acme     true
3   instagram  Acme          acme     true
```

## Tell Claude Code how to use it

Add a few lines to the `CLAUDE.md` file in your project. Claude Code reads it at the start of every session.

```markdown
## Social media

- Use the `zilfu` command. Read https://zilfu.app/docs/cli-commands.md before the first use.
- Our space is 1. Accounts: LinkedIn 1, Threads 2, Instagram 3.
- Always use `--draft`, unless I give you a date and time.
- Never run `zilfu posts create` without `--draft` or `--at`. It would publish at once.
- Only use facts from this repository. If a number is missing, ask me.
- After a timeout, run `zilfu posts list` before you try again.
```

The last line prevents double posts. If a request times out, the post may already exist.

## Write and schedule your first posts

Start `claude` in your project and ask for drafts:

> Read the newest entry in CHANGELOG.md. Write one post for LinkedIn and a shorter one for Threads about the change that matters most to customers. Show me the text first, then save both as drafts.

Claude Code will run something like this:

```bash
zilfu posts create --space 1 --account 1 --account 2 \
  --account-text 1="You can now export any report as a CSV file." \
  --account-text 2="Reports now export to CSV." \
  --draft
```

Read the drafts in the terminal, or open them in Zilfu to see how they will look. Then give it a time:

> Good. Delete the drafts and schedule both posts for Thursday at 9:00, Paris time.

The CLI cannot edit a post, so replacing the draft is the simple way. You can also open the draft in the app and set the time there. When Claude Code schedules posts, check the dates it prints:

```
id  account_id  status     scheduled_at
--  ----------  ---------  ---------------------------
7   1           scheduled  2027-01-14T08:00:00.000000Z
8   2           scheduled  2027-01-14T08:00:00.000000Z
```

Times are shown in UTC. 08:00 UTC is 9:00 in Paris in winter.

## More prompts to try

**Turn an article into a week of posts**

> Read content/blog/pricing-guide.md. Write three LinkedIn posts, each about a different point in the article. Save them as drafts.

**Post an image with a first comment**

> Upload images/launch.jpg and schedule it on Instagram for Friday at 17:00, Paris time, with a caption under 200 characters. Add our hashtags as a comment 5 minutes later.

**Find what works**

> Get the Threads numbers for last month with `zilfu analytics posts --json`. What do the five best posts have in common? Show me the numbers, and say so if there are too few posts to tell.

**Check for problems**

> List the posts that failed this week and explain each error in plain words. Do not change anything.

## How to stay in control

There are three layers. The first two reduce mistakes. Only the third one is a hard limit.

### 1. Instructions

The lines in `CLAUDE.md` tell Claude Code what you want. It normally follows them, but they are guidance, not a lock.

### 2. Permission rules

Claude Code can ask before it runs certain commands. Put this in `.claude/settings.json` to let it read freely, but ask you before it creates or deletes a post:

```json
{
  "permissions": {
    "allow": [
      "Bash(zilfu spaces list *)",
      "Bash(zilfu accounts list *)",
      "Bash(zilfu posts list *)",
      "Bash(zilfu analytics *)"
    ],
    "ask": ["Bash(zilfu posts create *)", "Bash(zilfu posts delete *)"]
  }
}
```

You might want a rule that allows `posts create` only with `--draft`. We do not recommend it. Anthropic's own documentation says that patterns which try to limit a command's arguments are ["fragile"](https://code.claude.com/docs/en/permissions), and that a rule like this is not a security boundary around the program.

### 3. An account that cannot publish

In Zilfu, an agent has the role of the person who signed in. So create a team member for the agent, give it the [**Creator** role](/docs/team#roles), and sign in to the CLI with that account.

Now everything it creates waits for approval, even with a publishing time:

```
id  account_id  status            scheduled_at
--  ----------  ----------------  ---------------------------
12  1           pending_approval  2027-01-15T09:00:00.000000Z
```

Someone on your team reads the post and approves it, or asks for changes. A post that nobody approves never goes out. This is the setup we suggest for client accounts, and for any agent that runs while nobody is watching.

There is one more thing to know. Zilfu has no read-only sign-in. To keep an agent away from your other clients, give its team member access to only the workspaces it needs.

## Run it on a schedule

You can ask Claude Code to do the same job every week, such as writing drafts from Friday's changelog. It has three ways to do that:

| Option                                                                            | Where it runs     | Good for                              |
| --------------------------------------------------------------------------------- | ----------------- | ------------------------------------- |
| [Cloud scheduled task](https://code.claude.com/docs/en/routines)                  | Anthropic's cloud | Weekly jobs, with your computer off   |
| [Desktop scheduled task](https://code.claude.com/docs/en/desktop-scheduled-tasks) | Your computer     | Jobs that need files on your computer |
| [`/loop`](https://code.claude.com/docs/en/scheduled-tasks)                        | An open session   | Checking something for a few hours    |

A cloud task starts from a fresh copy of your repository, so the CLI is not installed there. You have to install it, add your Zilfu key, and allow access to `app.zilfu.app`. Anthropic's guide to [cloud environments](https://code.claude.com/docs/en/cloud-environments) explains all three.

For your own scripts, `claude -p` runs one prompt and exits:

```bash
claude -p "Write a LinkedIn draft about the newest entry in CHANGELOG.md. Use the zilfu command with --draft." \
  --allowedTools "Read,Bash(zilfu *)"
```

This lets it run every `zilfu` command without asking, so only use it with a Creator account.

Remember that these options schedule the writing. The posts themselves wait in Zilfu, so they go out on time whether or not Claude Code is running.

## CLI or MCP?

Zilfu also has an MCP server, which Claude Code can use without a separate app. Add it with two commands, then approve it in the browser:

```bash
claude mcp add --transport http zilfu https://app.zilfu.app/mcp/social-media
claude mcp login zilfu
```

|                         | CLI                            | MCP server                   |
| ----------------------- | ------------------------------ | ---------------------------- |
| Set up                  | Install with npm, then sign in | Two commands, then sign in   |
| Create and schedule     | Yes                            | Yes                          |
| Upload a local file     | Yes, with one command          | You upload it in the browser |
| Edit or retry a post    | No                             | Yes                          |
| Use in your own scripts | Yes                            | No                           |
| Works in the Claude app | No                             | Yes                          |

Start with the CLI if your work is in a terminal. Choose MCP if you want to change posts after creating them, or if you also use Claude on the web or your phone. They use the same account, so you can switch at any time.

## Where Zilfu fits, and where it does not

The [CLI and the MCP server](/agents) are included in every Zilfu plan, from $19 a month for 10 accounts. Posts from an agent land in the same calendar as everyone else's, with the same [approvals](/features/approvals).

It is not a good fit in these cases:

- **You need Mastodon or Reddit.** You can connect Instagram, Facebook, Threads, TikTok, YouTube, LinkedIn, Pinterest, X and Bluesky.
- **You want the agent to answer comments on every network.** Through MCP, it can reply on Instagram, Facebook and Threads. The CLI can't answer comments.
- **You want the AI to be included.** Zilfu does not come with a model. You use your own Claude Code plan.

If you would rather write the code yourself, our [comparison of social media APIs](/blog/social-media-scheduling-api) is a good place to start.

## Sources

We ran the `zilfu` commands on 22 December 2026 with version 1.28.0, against a test copy of Zilfu. We read the Claude Code pages on the same day. We checked the two MCP commands on 26 December 2026 with Claude Code 2.1.358.

- **Zilfu.** [CLI commands](/docs/cli-commands), [CLI in scripts](/docs/cli-scripting), [connect an assistant](/docs/mcp-connecting) and [approvals](/docs/approvals).
- **Claude Code.** [Permissions](https://code.claude.com/docs/en/permissions), [scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks), [cloud scheduled tasks](https://code.claude.com/docs/en/routines) and [running Claude Code from a script](https://code.claude.com/docs/en/headless).
