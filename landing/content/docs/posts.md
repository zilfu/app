---
title: Writing posts
description: Write one post for several networks, change the text for each, and find, edit, or delete posts later.
section: Using Zilfu
order: 210
updated_at: 2026-12-30
---

Select **New post** in the sidebar, or press `C` anywhere in the app.

## Choose accounts

All connected accounts are selected at first. Clear the ones you don't want. An account that needs reconnecting is listed but not selected, and a paused account is hidden.

Zilfu creates one post for each account. After that they are independent: you can edit, retry, or delete one without changing the others.

## Change the text for one network

Write the main text first. Then select an account in the **Accounts** list and edit its version. **Reset** brings back the main text.

Media, time, and follow-up comment are the same for all accounts.

The list shows what is missing for each account, such as "Too long" or "Needs a board".

## Text limits

| Network   | Characters                      |
| --------- | ------------------------------- |
| X         | 280                             |
| Bluesky   | 300                             |
| Threads   | 500                             |
| Pinterest | 500                             |
| Instagram | 2,200                           |
| TikTok    | 2,200, or 4,000 for photo posts |
| LinkedIn  | 3,000                           |
| YouTube   | 5,000                           |
| Facebook  | 63,206                          |

Every network except YouTube needs some text, even when you add an image.

## Set options for a network

Some networks have their own options, such as the board on Pinterest or who can see a TikTok video. When several accounts are selected, select the account to see its options. The [network pages](/docs/networks) explain them.

## Add media or a follow-up comment

- **Media** opens your library. See [Media](/docs/media) for sizes and formats.
- **Comment** adds a comment that appears after the post is live, for example with a link. See [Follow-up comments](/docs/first-comments).

## Bring posts from another tool

You can import the scheduled posts of another tool, or a spreadsheet, as a CSV file. See [Importing posts](/docs/import-posts).

## Find a post

The [Posts](/posts) page has three views: **Calendar**, **Feed**, and **Table**. Feed and Table have these tabs:

| Tab           | What is in it                        |
| ------------- | ------------------------------------ |
| **Errors**    | Posts that failed. Hidden when empty |
| **Queue**     | Posts that will go out               |
| **Drafts**    | Posts that are not scheduled yet     |
| **Published** | Posts that are live                  |

Posts waiting for approval are on the [Approvals](/docs/approvals) page. They also appear in the calendar.

To see a published post again, select it in the calendar, or select **View** in Feed or Table. You see its text and media, and a link to the live post when Zilfu has one.

## Edit a post

You can edit a draft, a scheduled post, or a failed post, if you wrote it. Owners and managers can edit everyone's.

A post that is waiting for approval is locked. [Ask for changes](/docs/approvals#ask-for-changes) first, then edit it.

You cannot edit a post after it is published. Change it on the network itself.

## Delete a post

Open the post's menu and select **Delete**. You need a [role](/docs/team#roles) that can delete, but it does not have to be your post.

Deleting removes the post from Zilfu only. If it is already live, it stays on the network.

## Publish a thread

The composer writes single posts. To publish several connected posts on Threads, X, or Bluesky, ask an [AI assistant](/docs/mcp-prompts) or use the [API](/docs/api-recipes#publish-a-thread).
