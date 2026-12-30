---
title: Bluesky
description: Connect a Bluesky account to Zilfu and publish text, images, videos, and links with a preview card.
section: Networks
order: 390
updated_at: 2026-12-30
---

Zilfu publishes text, images, and videos to Bluesky. Links, mentions, and hashtags in your text can be clicked.

## Connect

Any account that signs in at bsky.social works, also if its name is your own domain. Accounts on servers that other people run cannot connect yet.

1. Open [**Settings → Accounts**](/accounts) and choose **Bluesky**.
2. Sign in on Bluesky's page and allow access.

You do not need an app password. You connect one account at a time.

## What you can post

- **Text only**, up to 300 characters.
- **Up to 10 images**, with text.
- **One video**, with text. Up to 10 minutes and 300 MB.

Text is always required. An emoji counts as one character.

You cannot mix images and a video in one post.

## Add a link

When a post has a link and no images or video, Zilfu adds a card with the title, description, and picture of the page. If the page has none of these, the link still works.

## Publish a multi-part thread

The composer writes one post at a time. To publish several connected posts, use one of these:

- An [AI assistant](/docs/mcp-prompts): "Turn these notes into a Bluesky thread with five replies."
- The [API](/docs/api-recipes#publish-a-thread)
- The [CLI](/docs/cli-commands#zilfu-posts-create), with `--reply`

Each part can have up to 300 characters.

## Also available

- [Follow-up comments](/docs/first-comments), up to 300 characters. They appear as a reply to your post
- [Analytics](/docs/analytics): likes, replies, reposts, quotes, bookmarks, and followers

## Not available

The inbox and the import of earlier posts do not work with Bluesky. Zilfu does not show how many views a post has.

## Common errors

| Message                                                        | What to do                                                       |
| -------------------------------------------------------------- | ---------------------------------------------------------------- |
| "This post has … characters, over Bluesky's limit of 300"      | Shorten the text, or write a shorter version for Bluesky         |
| "A Bluesky post takes one video or up to 10 images, not both." | Remove the other files, or take the Bluesky account off the post |
| "Bluesky refused this video"                                   | Read the reason in the message, then try another file            |
| "Bluesky could not be reached."                                | Wait a few minutes, then try again                               |

For other problems, see [Troubleshooting](/docs/troubleshooting).
