---
title: "Instagram MCP: How to Connect Claude or ChatGPT to Instagram"
excerpt: "Meta has no official MCP server for Instagram posts, but a scheduler can connect your assistant. See the steps for Claude and ChatGPT, six options and prices."
related:
  - how-to-schedule-social-media-posts-with-claude-code
  - automate-instagram-posting
  - instagram-api-access
category: Guide
published_at: 2027-01-06
read_minutes: 8
author:
  name: Maria
  title: Content Lead
  bio: Maria is the Content Lead at Zilfu, writing about social media scheduling, timing, and strategy.
funnel:
  - landing.features.ai-assistant
  - landing.agents
  - landing.features.approvals
faq:
  - q: Is there an Instagram MCP for Claude?
    a: "Yes, but not from Meta for normal posts. Schedulers such as <strong>Zilfu</strong>, <strong>Buffer</strong> and <strong>Metricool</strong> have an MCP server that Claude can use to post to Instagram. You add its address in Claude under Settings, Connectors, then sign in."
  - q: Does Instagram have an official MCP server?
    a: 'Not for posts, comments or messages. <a href="https://developers.facebook.com/documentation/mcp">Meta lists three MCP servers</a>: one for ads, one for developers who manage a Meta app, and one for WhatsApp Business.'
  - q: Can ChatGPT post to Instagram?
    a: "Yes, through an MCP server that can publish. In ChatGPT on the web, open Plugins, add a custom MCP server, and paste the address of your scheduler. Your ChatGPT plan or workspace has to allow custom servers."
  - q: Is there a free Instagram MCP server?
    a: "Yes. <strong>Buffer</strong> and <strong>Metricool</strong> both include MCP in their free plans, with a limit on posts. Open source servers are free too, but you need your own Meta app. Zilfu has a 7-day trial and then costs $19 a month."
  - q: Do I need a Meta developer app?
    a: "Not with a scheduler, because it already has one. You only sign in to Instagram. If you run an open source server yourself, you do need your own app and an access token, which expires after 60 days unless you renew it."
  - q: Does it work with a personal Instagram account?
    a: "No. Meta only lets apps post to <strong>Business</strong> and <strong>Creator</strong> accounts. Switching is free, in the Instagram app under Settings, Account type and tools."
  - q: Can Claude answer Instagram comments and messages?
    a: "Comments, yes. With <strong>Zilfu</strong>, Claude can list the comments that need a reply, suggest an answer, and send it when you say so. It can't read private messages. Some open source servers can."
  - q: Can an AI assistant post without asking me?
    a: "It can, if you let it. Ask for drafts, or connect the assistant with a team member who cannot publish. In Zilfu, everything that person's assistant writes then waits for approval."
---

An Instagram MCP server lets an AI assistant, such as Claude or ChatGPT, work with your Instagram account. Meta has no official one for normal posts, so you connect your assistant to a scheduler or run an open source server yourself. With a scheduler, it takes about two minutes, and prices start at $0.

After that, you can write "draft a post about our new menu for Thursday at 9:00", and the assistant puts it in your calendar.

> **Key takeaways**
>
> - Meta's own MCP servers cover ads, developer tools and WhatsApp Business. None of them publishes a normal Instagram post.
> - You need an Instagram Business or Creator account. A personal account does not work.
> - With a scheduler, you don't need a Meta developer app or a key.
> - Buffer and Metricool include MCP in their free plans. Zilfu includes it in every plan, from $19 a month for 10 accounts.
> - Ask for drafts first. Some tools publish at once if you don't give a time.

> **Good to know:** we make Zilfu, one of the tools on this page. We list what it can't do, and when another tool is the better choice.

## What is an Instagram MCP server?

MCP stands for Model Context Protocol. It is an open standard that lets an AI assistant use other tools. An MCP server gives the assistant a list of things it can do, such as "create a post" or "read the numbers for this account".

An assistant can't post to Instagram on its own. Instagram only accepts posts from apps that Meta knows. So something has to sit in between, and that is the job of the MCP server.

## Does Instagram have an official MCP server?

Not for posts. [Meta lists three MCP servers](https://developers.facebook.com/documentation/mcp), and each has a different job:

| Meta's server                | What it does                                            | Normal Instagram posts |
| ---------------------------- | ------------------------------------------------------- | ---------------------- |
| Meta Ads MCP                 | Creates ads and reports on them                         | No                     |
| Meta Social Technologies MCP | Helps developers manage their Meta app                  | No                     |
| WhatsApp Business Tools MCP  | Sets up phone numbers and templates, and sends messages | No                     |

If you see an "Instagram" connector in an app store for assistants, check who made it before you sign in. It may come from another company.

## Which Instagram MCP server should you choose?

There are three kinds: schedulers, automation services, and open source servers that you run yourself. We compared six.

| Server            | Kind                  | Your own Meta app | What it can post                        | Price                               |
| ----------------- | --------------------- | ----------------- | --------------------------------------- | ----------------------------------- |
| **Zilfu**         | Scheduler             | No                | Images, carousels, Reels and Stories    | $19 a month for 10 accounts         |
| **Buffer**        | Scheduler             | No                | Scheduled posts, edits and drafts       | Free for 3 channels, then $6 each   |
| **Metricool**     | Scheduler             | No                | Scheduled posts, also sent for review   | Free for 20 posts a month, then $25 |
| **Zapier**        | Automation            | No                | Photos and Reels, but no Stories        | Free plan with a limit on calls     |
| **Composio**      | For developers        | For some tasks    | Images, carousels and Reels, right away | Free plan with a limit on calls     |
| **instagram-mcp** | Open source, 23 tools | Yes               | Images, carousels and Reels             | Free, but you run it                |

Here is a quick way to choose:

- **You want it free, for one brand:** Buffer or Metricool.
- **You have many accounts, or clients who approve posts:** Zilfu.
- **You want Instagram to react to other apps:** Zapier.
- **You are a developer and want full control:** [`@mcpware/instagram-mcp`](https://socket.dev/npm/package/@mcpware/instagram-mcp) or another open source server. It can also read comments and send messages, but messages need a review by Meta.

Be careful with servers that ask for your Instagram password. They act as you, without Meta's permission, and that can put your account at risk.

## What do you need before you start?

1. **A Business or Creator account.** In the Instagram app, open **Settings → Account type and tools → Switch to professional account**. It is free.
2. **An account with a scheduler.** In Zilfu, start the 7-day trial, open **Settings → Accounts**, and choose **Instagram**. You sign in with Instagram, so you don't need a Facebook Page.
3. **An assistant that accepts custom servers.** Claude does on every plan. On the free plan, you can add one.

The steps below use Zilfu. For another scheduler, the steps are almost the same, with a different address.

## How do you connect Claude to Instagram?

1. In Claude, open **Settings → Connectors → Add custom connector**.
2. Paste this address and add it. Leave the OAuth fields empty.

   ```
   https://app.zilfu.app/mcp/social-media
   ```

3. Choose **Connect**, sign in to Zilfu, and approve the request.

On a Team or Enterprise plan, an owner adds the connector first, in the organization's settings.

To check that it works, ask: "List my Zilfu workspaces." Claude should answer with the names.

### Claude Code

Run these two commands, and approve the request in the browser:

```bash
claude mcp add --transport http zilfu https://app.zilfu.app/mcp/social-media
claude mcp login zilfu
```

In a terminal, you can also use our command line app. Our guide to [scheduling posts with Claude Code](/blog/how-to-schedule-social-media-posts-with-claude-code) compares both.

## How do you connect ChatGPT to Instagram?

Do this in ChatGPT on the web.

1. Open **Plugins**, choose the plus, then **Add custom MCP server**.
2. Name it Zilfu, paste `https://app.zilfu.app/mcp/social-media`, and keep **OAuth**.
3. Create it and install it.
4. Sign in to Zilfu if asked, and approve the request.

If you can't see **Add custom MCP server**, your ChatGPT plan or workspace may not allow it. By default, ChatGPT asks you before it creates or changes something.

For Cursor, VS Code, Codex and Gemini CLI, follow the steps in [Connect an assistant](/docs/mcp-connecting).

## What can you ask it to do?

Copy one of these, and change the names and times. Always give a date, a time and a timezone.

**Write a post:**

> In the Acme workspace, draft an Instagram post about our new winter menu. Keep it under 80 words. Save it as a draft and show me the text.

**Add a photo or video:**

> I want to post a photo to our Instagram account. Give me the upload link.

You open the link, add your files, and tell the assistant when you are done. The link works for one hour.

**Schedule it:**

> Schedule that draft for Thursday 14 January at 9:00, Rome time. Add the booking link as a comment five minutes later.

**Fix a problem:**

> Did any Instagram posts fail this week? Tell me why and what to change.

**Answer comments:**

> Which Instagram comments need a reply? Write an answer for each, and wait for my OK.

A reply is public at once, and Zilfu can't take it back, so read each one first.

**Read the results:**

> Compare our Instagram account this month with last month. Keep it to five lines.

There are more in our [example prompts](/docs/mcp-prompts).

## What can't it do?

Some limits come from Instagram, so they are the same on every tool:

- **No text-only posts.** Every post needs an image or a video.
- **2,200 characters** for the caption.
- **A daily limit on posts from apps.** Meta's documentation says 100 in one place and 50 in others. Our guide to the [Instagram request limit](/blog/instagram-api-request-limit-reached) shows how to see your own number.

Others come from Zilfu. The assistant can't:

- edit a post after it is published
- connect a new Instagram account, because you sign in yourself
- approve a post, or read private messages

## How do you stop it from posting by mistake?

In Zilfu, a new post without a time goes out **at once**, unless you ask for a draft. So start with these three habits:

1. **Ask for drafts.** Read them in the calendar, and schedule them yourself.
2. **Ask for a plan first.** For example: "Show me the plan and wait for my OK."
3. **Give the assistant its own team member.** Invite one with the **Creator** role, and connect the assistant with that account. It can write and suggest times, but nothing goes out until someone [approves](/features/approvals) it.

We suggest the third one for client accounts. An assistant can do everything that its user can do, and there is no read-only access. You can also [limit that person to some workspaces](/docs/team#limit-someone-to-some-workspaces).

To remove an assistant, open **Settings → AI agents** in Zilfu, select it, and choose **Disconnect**.

## Where Zilfu fits, and where it does not

The [MCP server](/features/ai-assistant) has 25 tools and is included in every plan, from $19 a month for 10 accounts. The same connection also works for Facebook, Threads, TikTok, YouTube, LinkedIn and Pinterest, so you can ask for one post in several versions.

**Choose something else if:**

- **You want a free plan.** Zilfu has a 7-day trial, without a card. Buffer and Metricool have free plans.
- **You want the assistant to answer private messages.** Look at an open source server.
- **You want the AI to be included.** Zilfu does not come with a model. You use your own Claude or ChatGPT.

## Sources

We checked these pages on 27 December 2026. We checked the two Claude Code commands on 26 December 2026.

- **Meta.** [MCP servers](https://developers.facebook.com/documentation/mcp) and [publishing content](https://developers.facebook.com/docs/instagram-platform/content-publishing/).
- **Claude.** [Custom connectors](https://support.claude.com/en/articles/11175166-custom-connectors).
- **ChatGPT.** [Add a custom MCP server](https://developers.openai.com/api/docs/guides/custom-mcp-server).
- **Zilfu.** [Connect an assistant](/docs/mcp-connecting), [tools](/docs/mcp-tools) and [Instagram](/docs/instagram).
- **Buffer.** [MCP server](https://developers.buffer.com/guides/integrations/mcp.md) and [prices](https://buffer.com/pricing).
- **Metricool.** [MCP limits and plans](https://help.metricool.com/en/article/mcp-limits-and-plan-requirements-h72jg/) and [pricing](https://metricool.com/pricing/).
- **Zapier.** [Instagram for Business](https://zapier.com/mcp/instagram-for-business).
- **Composio.** [Instagram](https://docs.composio.dev/kb/guide/toolkits-instagram.md) and [pricing](https://composio.dev/pricing).
- **instagram-mcp.** [Package page](https://socket.dev/npm/package/@mcpware/instagram-mcp).
