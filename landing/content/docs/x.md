---
title: X
description: Connect an X (Twitter) account to Zilfu and publish text, images, videos, and multi-part threads.
section: Networks
order: 380
updated_at: 2026-12-27
---

Zilfu publishes text, images, videos, and multi-part threads to X. It also collects analytics.

## Connect

Any X account works.

1. Open [**Settings → Accounts**](/accounts) and choose **X**.
2. Sign in and allow every permission.

You connect one account at a time.

## What you can post

- **Text only**, up to 280 characters.
- **One or several images**, with text.
- **One video**, with text. Up to 20 minutes, 1920 px wide, and 1 GB.

Text is always required. X counts an emoji, and most characters outside the Latin alphabet, as two.

To publish a multi-part thread, use an [AI assistant](/docs/mcp-prompts), the [API](/docs/api-recipes#publish-a-thread), or the [CLI](/docs/cli-commands#zilfu-posts-create). To cut a long text into parts first, use the free [thread splitter](/tools/thread-splitter).

## Also available

- [Analytics](/docs/analytics): impressions, likes, replies, reposts, quotes, bookmarks, and followers

## Not available

Follow-up comments, the inbox, and the import of earlier posts do not work with X.

## Common errors

| Message                                                             | What to do                                                                                              |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| "X counts this post as … characters, over its 280-character limit." | Shorten the text                                                                                        |
| "X accepted the connection for …, but …"                            | X limits what Zilfu can post. Reconnecting does not help. Email [info@zilfu.app](mailto:info@zilfu.app) |
| "X no longer accepts the connection …"                              | Reconnect, then retry the post                                                                          |

For other problems, see [Troubleshooting](/docs/troubleshooting).
