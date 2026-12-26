---
title: Automations overview
description: Create posts from n8n, Make, or Zapier, for example when a file lands in Google Drive or a row is added to a sheet.
section: Automations
order: 550
updated_at: 2026-12-26
---

Automation tools connect the apps you already use. With one of them, Zilfu can create a post when you add a photo to a Google Drive folder, fill in a form, or finish a row in a Google Sheet.

They use the [Zilfu API](/docs/api-quickstart), which is included in every plan. You don't need your own developer app for Instagram, LinkedIn, or TikTok.

## Choose a tool

| Tool                   | Good for                          | What you do                  | Plan you need there                      |
| ---------------------- | --------------------------------- | ---------------------------- | ---------------------------------------- |
| [n8n](/docs/n8n)       | The quickest start                | Import a ready-made workflow | Any, or free on your own server          |
| [Make](/docs/make)     | Building it yourself without code | Add the modules one by one   | The free plan works for files up to 5 MB |
| [Zapier](/docs/zapier) | People who already use Zapier     | Paste one block of code      | A paid plan                              |

Zilfu is not in the app lists of these tools. The recipes use the general steps that each tool has for calling an API.

## Find a recipe

| What you want                                | n8n                                                    | Make                                                   | Zapier                                                 |
| -------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------ |
| Post new files from a Google Drive folder    | [Import](/docs/n8n#post-new-files-from-google-drive)   | [Build](/docs/make#post-new-files-from-google-drive)   | [Build](/docs/zapier#post-new-files-from-google-drive) |
| Post from a form                             | [Import](/docs/n8n#post-from-a-form)                   |                                                        |                                                        |
| Post Instagram carousels from a Google Sheet | [Import](/docs/n8n#post-carousels-from-a-google-sheet) | [Build](/docs/make#post-carousels-from-a-google-sheet) |                                                        |
| Post text from any app                       |                                                        | [Build](/docs/make#post-text-from-any-app)             | [Build](/docs/zapier#post-text-from-any-app)           |
| Get told when a post fails                   | [Set up](#get-told-when-a-post-fails)                  | [Set up](#get-told-when-a-post-fails)                  | [Set up](#get-told-when-a-post-fails)                  |

## Before you start

1. **Connect your social accounts** in Zilfu. See [Social accounts](/docs/accounts).
2. **Copy your API key.** Open [**Settings → REST APIs**](/settings/api). Under **Additional tokens**, create a token for the automation, so that you can revoke it later without touching anything else.
3. **Start with drafts.** Every recipe can save drafts, so you can check the first posts in Zilfu before anything goes out.

> Treat the key like a password. Anyone who has it can post to your accounts.

If someone should check the posts, use the key of a team member with the **Creator** role. Their posts wait for [approval](/docs/approvals).

## Get told when a post fails

This works the other way round: Zilfu sends a message to your tool, and the tool passes it on to Slack, email, or a sheet.

1. Start a new automation with the step that waits for a message:

   | Tool   | First step                            |
   | ------ | ------------------------------------- |
   | n8n    | **Webhook**, with the method **POST** |
   | Make   | **Webhooks → Custom webhook**         |
   | Zapier | **Webhooks by Zapier → Catch Hook**   |

2. Copy the address that the step shows. In n8n, use the **Production URL**.
3. In Zilfu, open [**Settings → Webhooks**](/posts?panel=settings&settings=webhooks) and select **Add Webhook**.
4. Paste the address, tick `post.failed`, and select **Create Webhook**.
5. Add a second step that sends you the message. The reason is in `error`, inside `data`.
6. Turn the automation on.

You can tick other events too, such as `post.published` with a link to the live post. [Webhooks](/docs/webhooks) lists them all.

## If you run Zilfu on your own server

Replace `https://app.zilfu.app` with your own address in every step. The automation tool has to be able to reach it.
