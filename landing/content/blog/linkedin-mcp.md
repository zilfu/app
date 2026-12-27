---
title: "LinkedIn MCP: Post to Profiles and Pages From Claude"
excerpt: "LinkedIn's own MCP server only posts jobs. See which servers can publish to your profile and company page, what they cost, and how to connect Claude."
related:
  - instagram-mcp
  - linkedin-api-403-company-page
  - best-time-to-post-on-linkedin
category: Guide
published_at: 2026-12-27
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
  - q: Is there a LinkedIn MCP for Claude?
    a: "Yes. LinkedIn's own one, <strong>LinkedIn Hiring Pro</strong>, only posts a job. To publish normal posts, connect Claude to a scheduler such as <strong>Zilfu</strong>, <strong>Buffer</strong> or <strong>Metricool</strong>, or to <strong>Zapier</strong>."
  - q: Does LinkedIn have an official MCP server?
    a: 'Only for hiring. <a href="https://claude.com/marketplace/plugins/linkedin-hiring-pro">LinkedIn Hiring Pro</a> drafts and posts one free job from Claude. We found no LinkedIn server for posts, page numbers, ads or messages.'
  - q: Can Claude post to a LinkedIn company page?
    a: "Yes, through a tool that LinkedIn has approved for company pages. In Zilfu, you sign in with a LinkedIn profile that is an <strong>admin</strong> of the page, choose the page, and then connect Claude."
  - q: Can ChatGPT post to LinkedIn?
    a: "Yes, through an MCP server that can publish. In ChatGPT on the web, open Plugins, add a custom MCP server, and paste the address of your scheduler. Your ChatGPT plan or workspace has to allow custom servers."
  - q: Is there a free LinkedIn MCP server?
    a: "Yes. <strong>Buffer</strong> includes MCP in its free plan, for up to 3 channels. <strong>Zapier</strong> has a free plan with 100 tasks a month. Metricool's free plan does not include LinkedIn. Zilfu has a 7-day trial and then costs $19 a month."
  - q: Can a LinkedIn MCP server get my account restricted?
    a: "Some can. Servers that control a browser signed in as you go against LinkedIn's User Agreement, and LinkedIn can restrict accounts for it. Tools that use LinkedIn's official sign-in don't need your password or your browser."
  - q: Can Claude read my LinkedIn messages or search for people?
    a: "Not with Zilfu or the other schedulers here. Some open source servers can, by controlling a browser that is signed in as you. That is the kind that can put your account at risk."
  - q: Can Claude post a PDF carousel to LinkedIn?
    a: "Yes, with <strong>Zilfu</strong> or <strong>Buffer</strong>. In Zilfu, ask Claude for an upload link, add your PDF, and give it a title. LinkedIn shows each page as a slide. The PDF can have up to 100 MB and 300 pages."
---

A LinkedIn MCP server lets an AI assistant, such as Claude or ChatGPT, work with your LinkedIn account. LinkedIn's own server only posts a job, so to publish normal posts you connect your assistant to a scheduler. That takes about two minutes, and prices start at $0.

After that, you can write "draft a post about our new office for Thursday at 9:00", and the assistant puts it in your calendar, for your profile or your company page.

> **Key takeaways**
>
> - LinkedIn has one official MCP server, LinkedIn Hiring Pro. It drafts and posts one free job, and nothing else.
> - The open source server that comes up first in searches can't publish posts. It reads LinkedIn through a browser signed in as you, and that can get your account restricted.
> - Schedulers can publish to profiles and company pages. For a page, you must be an admin of it.
> - Buffer is free for 3 channels. Zilfu includes MCP in every plan, from $19 a month for 10 accounts.
> - Ask for drafts first. Some tools publish at once if you don't give a time.

> **Good to know:** we make Zilfu, one of the tools on this page. We list what it can't do, and when another tool is the better choice.

## What is a LinkedIn MCP server?

MCP stands for Model Context Protocol. It is an open standard that lets an AI assistant use other tools. An MCP server gives the assistant a list of things it can do, such as "create a post" or "read the numbers for this page".

Many different things are called "LinkedIn MCP". Some publish posts, some look for people or jobs, and one posts a job. So check what a server does before you connect it.

## Does LinkedIn have an official MCP server?

Yes, but only for hiring. It is called [LinkedIn Hiring Pro](https://claude.com/marketplace/plugins/linkedin-hiring-pro), and it has been in Claude's directory since October 2026.

| What you want to do                      | LinkedIn Hiring Pro |
| ---------------------------------------- | ------------------- |
| Draft and post one free job              | Yes                 |
| Create paid jobs, or edit and close jobs | No                  |
| Publish a post to your profile or page   | No                  |
| Read your page numbers, messages or ads  | No                  |

We found no LinkedIn server for posts, page numbers, ads or messages. If a tool calls itself the "official LinkedIn connector", check who made it before you sign in.

## Which LinkedIn MCP server should you choose?

We compared six that people often find. Only five of them can publish a post.

| Server                  | Kind           | Your profile | Company page              | Price                                      |
| ----------------------- | -------------- | ------------ | ------------------------- | ------------------------------------------ |
| **Zilfu**               | Scheduler      | Yes          | Yes                       | $19 a month for 10 accounts                |
| **Buffer**              | Scheduler      | Yes          | Yes                       | Free for 3 channels, then $6 each          |
| **Metricool**           | Scheduler      | Yes          | Yes                       | $25 a month. The free plan has no LinkedIn |
| **Zapier**              | Automation     | Yes          | Yes                       | Free plan with 100 tasks a month           |
| **Composio**            | For developers | Yes          | Needs an extra permission | Free plan with a limit on calls            |
| **linkedin-mcp-server** | Open source    | No           | No                        | Free, but you run it                       |

Here is a quick way to choose:

- **You want it free:** Buffer. Its free plan includes LinkedIn.
- **You have many accounts, or clients who approve posts:** Zilfu.
- **You want LinkedIn to react to other apps:** Zapier.
- **You are a developer and build your own agent:** Composio. For company pages, plan to use your own LinkedIn app.
- **You want to search for people or jobs:** none of the schedulers do that. Read the next part first.

## Can a LinkedIn MCP server get your account restricted?

Yes, some can. It depends on how the server gets in:

- **Through LinkedIn's official sign-in.** You approve the tool on LinkedIn's own page. The tool never sees your password, and it can only do what you allowed. Schedulers work this way.
- **Through a browser signed in as you.** The server opens LinkedIn and clicks and reads like a person.

The [LinkedIn User Agreement](https://www.linkedin.com/legal/user-agreement) does not allow software that copies data from the site, or bots that use it without permission. LinkedIn can restrict or close an account for that.

The open source project that comes up first in searches, [`linkedin-mcp-server`](https://github.com/stickerdaniel/linkedin-mcp-server), works in the second way, and it says so openly. Its own page warns that accounts "can be restricted or banned". It reads profiles, companies, jobs and messages, but it has no tool that publishes a post.

If your LinkedIn account matters for your work, don't connect it to a server that asks for your password or your browser session.

## What do you need before you start?

1. **The right role, for a company page.** Your LinkedIn profile must be an **admin** of the page. For your own profile, you need nothing special.
2. **An account with a scheduler.** In Zilfu, start the 7-day trial, open **Settings → Accounts**, and choose **LinkedIn**. Allow every permission, then choose your profile, your pages, or both.
3. **An assistant that accepts custom servers.** Claude does on every plan. On the free plan, you can add one.

You don't need a LinkedIn developer app. If you want to build your own, our guide to the [LinkedIn 403 error](/blog/linkedin-api-403-company-page) explains the approval that company pages need.

The steps below use Zilfu. For another scheduler, the steps are almost the same, with a different address.

## How do you connect Claude to LinkedIn?

1. In Claude, open **Settings → Connectors → Add custom connector**.
2. Paste this address and add it. Leave the OAuth fields empty.

   ```
   https://app.zilfu.app/mcp/social-media
   ```

3. Choose **Connect**, sign in to Zilfu, and approve the request.

On a Team or Enterprise plan, an owner adds the connector first, in the organization's settings.

To check that it works, ask: "Which LinkedIn accounts do I have in Zilfu?" Claude should answer with your profile and your pages.

### Claude Code

Run these two commands, and approve the request in the browser:

```bash
claude mcp add --transport http zilfu https://app.zilfu.app/mcp/social-media
claude mcp login zilfu
```

## How do you connect ChatGPT to LinkedIn?

Do this in ChatGPT on the web.

1. Open **Plugins**, choose the plus, then **Add custom MCP server**.
2. Name it Zilfu, paste `https://app.zilfu.app/mcp/social-media`, and keep **OAuth**.
3. Create it and install it.
4. Sign in to Zilfu if asked, and approve the request.

If you can't see **Add custom MCP server**, your ChatGPT plan or workspace may not allow it. By default, ChatGPT asks you before it creates or changes something.

For Cursor, VS Code, Codex and Gemini CLI, follow the steps in [Connect an assistant](/docs/mcp-connecting).

## What can you ask it to do?

Copy one of these, and change the names and times. Always say if you mean your profile or your page, and give a date, a time and a timezone.

**Turn an article into a post:**

> Read this article and draft a LinkedIn post about it for our company page. Keep it under 150 words, and start with the most useful number. Save it as a draft and show me the text.

**Write two versions:**

> Draft the same news twice: one for our company page, and one for my own profile, written as me. Show me both.

**Schedule it, with the link in a comment:**

> Schedule both for Thursday 14 January at 9:00, Rome time. Add the link to the article as a comment five minutes later.

**Add a photo, a video or a PDF carousel:**

> I want to add a photo to that draft. Give me the upload link.

You open the link, add your files, and tell the assistant when you are done. The link works for one hour.

**Read the results:**

> Which posts on our LinkedIn page got the most clicks last month? Keep it to five lines.

There are more in our [example prompts](/docs/mcp-prompts). To pick a time, see the [best time to post on LinkedIn](/blog/best-time-to-post-on-linkedin).

## What can't it do?

Here is what you can publish to LinkedIn with Zilfu, and what you can't:

| Post                            | Zilfu                            |
| ------------------------------- | -------------------------------- |
| Text only                       | Yes, up to 3,000 characters      |
| One or several images           | Yes, with text                   |
| One video                       | Yes, with text, up to 20 minutes |
| PDF documents and carousels     | Yes, one PDF of up to 300 pages  |
| Polls                           | No                               |
| Mentions of people or companies | No, `@name` stays normal text    |
| Posts for your connections only | No, posts are always public      |

The assistant also can't:

- edit a post after it is published
- connect a new LinkedIn account, because you sign in yourself
- approve a post, or answer comments and private messages
- see how many followers your own profile has. For company pages, it can

## How do you stop it from posting by mistake?

In Zilfu, a new post without a time goes out **at once**, unless you ask for a draft. On your own profile, that is a post in your name. So start with these three habits:

1. **Ask for drafts.** Read them in the calendar, and schedule them yourself.
2. **Ask for a plan first.** For example: "Show me the plan and wait for my OK."
3. **Give the assistant its own team member.** Invite one with the **Creator** role, and connect the assistant with that account. It can write and suggest times, but nothing goes out until someone [approves](/features/approvals) it.

We suggest the third one when you post for a client or for your boss. An assistant can do everything that its user can do, and there is no read-only access.

To remove an assistant, open **Settings → AI agents** in Zilfu, select it, and choose **Disconnect**.

## Where Zilfu fits, and where it does not

The [MCP server](/features/ai-assistant) has 25 tools and is included in every plan, from $19 a month for 10 accounts. Your profile and each page count as one account each. The same connection also works for Facebook, Instagram, Threads, TikTok, YouTube and Pinterest. For Instagram, see our [Instagram MCP guide](/blog/instagram-mcp).

If a client owns the page, you don't need their password. Send them a [client link](/docs/accounts#ask-a-client-to-connect-their-account), and they connect the page themselves.

**Choose something else if:**

- **You want a free plan.** Zilfu has a 7-day trial, without a card. Buffer has a free plan that includes LinkedIn.
- **You often post polls or mentions.** Buffer and Metricool both have mentions for LinkedIn in their apps, and Metricool also has polls.
- **You want to find people, jobs or leads.** Zilfu only works with your own accounts and posts.
- **You want the AI to be included.** Zilfu does not come with a model. You use your own Claude or ChatGPT.

## Sources

We checked these pages on 27 December 2026. We checked the two Claude Code commands on 26 December 2026.

- **LinkedIn.** [LinkedIn Hiring Pro](https://claude.com/marketplace/plugins/linkedin-hiring-pro) in Claude's directory, [posts API and permissions](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api), and the [User Agreement](https://www.linkedin.com/legal/user-agreement), which we read in [LinkedIn's report to the State of California](https://oag.ca.gov/sites/default/files/LinkedIn%20California%20Terms%20of%20Service%20Report%20--%20H2%202024.pdf/LinkedIn%20California%20Terms%20of%20Service%20Report%20--%20H2%202024.pdf) for the second half of 2024.
- **linkedin-mcp-server.** [Project page](https://github.com/stickerdaniel/linkedin-mcp-server).
- **Claude.** [Custom connectors](https://support.claude.com/en/articles/11175166-custom-connectors).
- **ChatGPT.** [Add a custom MCP server](https://developers.openai.com/api/docs/guides/custom-mcp-server).
- **Zilfu.** [Connect an assistant](/docs/mcp-connecting), [tools](/docs/mcp-tools) and [LinkedIn](/docs/linkedin).
- **Buffer.** [MCP server](https://developers.buffer.com/guides/integrations/mcp.md), [LinkedIn](https://support.buffer.com/articles/using-linkedin-with-buffer-K7tRkGD3mH) and [prices](https://buffer.com/pricing).
- **Metricool.** [MCP limits and plans](https://help.metricool.com/en/article/mcp-limits-and-plan-requirements-h72jg/), [LinkedIn posts](https://help.metricool.com/en/article/schedule-and-publish-on-linkedin-hcratc/) and [pricing](https://metricool.com/pricing/).
- **Zapier.** [LinkedIn](https://zapier.com/mcp/linkedin) and [prices](https://zapier.com/pricing).
- **Composio.** [LinkedIn](https://composio.dev/toolkits/linkedin.md) and [pricing](https://composio.dev/pricing).
