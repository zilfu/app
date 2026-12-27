---
title: n8n
description: Import a ready-made n8n workflow that posts from a form, a Google Drive folder, or a Google Sheet.
section: Automations
order: 560
updated_at: 2026-12-27
---

There are three workflows to import. They work on n8n Cloud and on your own server, and only use nodes that come with n8n.

You need an n8n account, and your [Zilfu API key](/docs/automations#before-you-start).

## Import a workflow

1. In n8n, create a workflow.
2. Open the menu with the three dots and choose **Import → From URL**.
3. Paste the address of the workflow you want.
4. Open **Get workspace**. Under **Bearer Auth**, create a credential and paste your Zilfu API key.
5. Open the other nodes with a red mark that ask for the same credential, and pick it.

Then follow the steps for your workflow below.

## Post from a form

You open a page, choose a photo or video, write the caption, and tick the networks. You can also choose a PDF if you only tick LinkedIn.

```text
https://zilfu.app/n8n/post-from-form.json
```

1. Import the workflow and add your key.
2. Select **Execute**, fill in the form, and choose **Save as a draft** under **When**.
3. Check the draft in Zilfu.
4. Select **Publish**. From now on, use the form's **Production URL**.

Anyone who has the form's address can use it. To protect it, open **New post form** and set **Authentication** to **Basic Auth**.

## Post new files from Google Drive

You put a photo or video in a folder, and n8n creates the posts. A PDF works too, if LinkedIn is the only network under **Caption and networks**.

```text
https://zilfu.app/n8n/post-from-google-drive.json
```

1. Import the workflow and add your key.
2. Connect Google Drive in the first two nodes, and pick the folder to watch.
3. Open **Caption and networks** and choose your networks.
4. Put a file in the folder and select **Execute**. The draft appears in Zilfu.
5. Select **Publish**. n8n now looks for new files every minute.

The caption is the file's description in Google Drive, under **File information → Details**. Write it before you move the file into the folder. Without a description, the caption is the name of the file.

## Post carousels from a Google Sheet

Each row of the sheet becomes one Instagram carousel.

```text
https://zilfu.app/n8n/carousel-from-google-sheet.json
```

1. Make a sheet with these columns in the first row:

   | Caption              | Images                         | Networks  | Date             | Status |
   | -------------------- | ------------------------------ | --------- | ---------------- | ------ |
   | Five tips for spring | The links, separated by commas | Instagram | 2027-01-15 18:00 | Ready  |

2. Import the workflow and add your key.
3. Pick your sheet in **Get next ready row** and in **Mark row as done**. Connect Google Drive in **Download image**.
4. Set your time zone in the workflow's settings.
5. Leave **Date** empty in one row, set its status to `Ready`, and select **Execute**. The carousel appears in Zilfu as a draft.
6. Select **Publish**. Once an hour, n8n takes the first row that is ready.

A row with a date in the future is scheduled for that time. Any other row is saved as a draft.

## Schedule instead of saving drafts

In the form, choose **Next free posting time** or **Post now** under **When**.

In the Google Drive workflow, open **Caption and networks** and change **When** to `Next free posting time`. You need [posting times](/docs/scheduling#set-up-posting-times) for this. If none is free, the post is saved as a draft.

## If something fails

| What you see                    | What to do                                                                       |
| ------------------------------- | -------------------------------------------------------------------------------- |
| `401`                           | The key is wrong or was replaced. Copy it again, without spaces                  |
| "Select at least one account."  | You have no active account on the networks you chose. Connect one in Zilfu       |
| "The selected mime is invalid." | Use JPEG, PNG, WebP, MP4, MOV, or PDF. Convert iPhone photos in HEIC first       |
| `403` when a file is uploaded   | The upload address only works for 15 minutes. Run the workflow again             |
| It posts to the wrong workspace | The workflows use your first workspace. The guide below shows how to change that |

## Learn more

- [Post to Instagram, LinkedIn and TikTok from n8n](/blog/n8n-post-to-instagram-linkedin-tiktok) has pictures of the workflows, and explains how to change them.
- [Instagram carousels from a Google Sheet](/blog/instagram-carousel-google-sheets-make-n8n) covers the sheet in detail.
