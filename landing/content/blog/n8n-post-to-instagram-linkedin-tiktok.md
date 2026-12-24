---
title: "Post to Instagram, LinkedIn and TikTok From n8n"
excerpt: "Two n8n workflows to import: one posts from a form, the other from a Google Drive folder. No developer app needed for Instagram, LinkedIn or TikTok."
related:
  - make-post-google-drive-to-instagram
  - instagram-error-9004-2207052
  - how-to-schedule-social-media-posts-with-an-api
category: Guide
published_at: 2026-12-24
updated_at: 2026-12-24
read_minutes: 6
author:
  name: Maria
  title: Content Lead
  bio: Maria is the Content Lead at Zilfu, writing about social media scheduling, timing, and strategy.
funnel:
  - landing.features.api
  - landing.features.scheduling
  - landing.features.approvals
faq:
  - q: Can n8n post to Instagram, LinkedIn and TikTok?
    a: "Yes, in two ways. You can call each network yourself, which needs a developer app for each one, and a review by TikTok and by LinkedIn for company pages. Or you can call a scheduler that has already passed those reviews, with n8n's normal HTTP Request node. This guide does the second."
  - q: Do I need a community node?
    a: "No. Both workflows only use nodes that come with n8n, so they also run on n8n Cloud."
  - q: Is it free?
    a: "n8n is free on your own server. Zilfu is too, if you host it yourself, but then you need your own app for each network. The hosted version starts at $19 a month for 10 accounts. You can try it for 7 days without a card, and the API is included."
  - q: Why does my file not arrive in the HTTP Request node?
    a: "An HTTP Request node replaces the file with the answer it gets, so the next node has nothing to upload. Our workflows bring the file back with a Merge node, set to Combine and Position."
  - q: Can n8n post videos?
    a: "Yes, MP4 and MOV. On n8n Cloud, large files can use up the memory of your plan. If a run stops at the upload, try a smaller file first."
  - q: Can I write the captions with AI?
    a: "Yes. Add an AI node before the caption is set, and use its answer as the caption. Keep the posts as drafts, so that a person reads them before they go out."
---

You can post to Instagram, LinkedIn and TikTok from n8n without a developer app for each network. n8n sends your file to a scheduler with its normal HTTP Request node, and the scheduler posts it. This guide uses Zilfu, which we make.

There are two workflows to import. One starts from a form, and the other from a Google Drive folder.

> **Key takeaways**
>
> - Import a workflow, add one API key, and send a test draft.
> - You don't need a community node, or an app from Meta, LinkedIn or TikTok.
> - The file is copied to Zilfu, so Google Drive links can't break the post.
> - Everything can start as a draft. Nothing goes out until you say so.

## Why not call the networks directly?

You can, and n8n has a node for some of them. The work is in the networks' rules:

- **TikTok** keeps posts private until it has audited your app, and it [doesn't accept apps for your own accounts](/blog/tiktok-api-posts-private).
- **LinkedIn** has to approve your app before it can [post to a company page](/blog/linkedin-api-403-company-page).
- **Instagram** downloads the file from a link, and [Google Drive links often fail](/blog/instagram-error-9004-2207052).

If you only post to your own Instagram account and your files are on a normal web host, calling Instagram directly is fine. For several networks, a scheduler saves you the reviews.

## What you need

- An n8n account, or n8n on your own server
- A Zilfu account with your social accounts connected. The [free trial](/pricing) is enough to test
- Your API key. In Zilfu, open [**Settings → REST APIs**](/settings/api) and select **Copy**

## Workflow 1: post from a form

You open a page, choose a photo or video, write the caption, tick the networks, and choose when to post.

![The form workflow in n8n: the form starts it, four nodes ask Zilfu for the workspace, the accounts, the free posting times and an upload address, then the file is uploaded and the posts are created](/images/articles/n8n-post-from-form.webp)

### 1. Import it

In n8n, create a workflow, open the menu with the three dots, and choose **Import → From URL**. Paste this address:

```text
https://zilfu.app/n8n/post-from-form.json
```

You can also [download the file](/n8n/post-from-form.json) and choose **From file**.

### 2. Add your key

Open **Get workspace**. Under **Bearer Auth**, create a credential and paste your Zilfu API key. Then open the four other nodes with a red mark and pick the same credential.

### 3. Send a draft

Select **Execute**. Fill in the form, and choose **Save as a draft** under **When**. The draft appears in Zilfu, once for each account.

### 4. Turn it on

Select **Publish**, and use the form's **Production URL** from now on. Under **When** you have three choices:

| Choice                 | What happens                                                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Save as a draft        | Nothing goes out until you schedule it in Zilfu                                                                                  |
| Next free posting time | It takes the next of your weekly [posting times](/docs/scheduling#set-up-posting-times). If none is free, it is saved as a draft |
| Post now               | It goes out right away                                                                                                           |

> **Good to know:** anyone who has the form's address can use it. To protect it, open **New post form** and set **Authentication** to **Basic Auth**.

## Workflow 2: post new files from Google Drive

You put a photo or video in a folder, and n8n picks it up. The caption is the file's description in Google Drive.

![The Google Drive workflow in n8n: a new file in a folder starts it, the file is downloaded, the caption and networks are set, and the rest is the same as in the form workflow](/images/articles/n8n-post-from-google-drive.webp)

1. **Import it** from this address, or [download the file](/n8n/post-from-google-drive.json):

   ```text
   https://zilfu.app/n8n/post-from-google-drive.json
   ```

2. **Connect Google Drive** in the first two nodes, and pick the folder to watch. On n8n Cloud, you select **Sign in with Google**. On your own server, n8n needs [a Google Cloud project](https://docs.n8n.io/integrations/builtin/credentials/google/oauth-single-service) first.
3. **Add your Zilfu key** in the five nodes with a red mark, as in the first workflow.
4. **Choose your networks** in **Caption and networks**. It starts with Instagram, LinkedIn and TikTok.
5. **Test it.** Put a file in the folder, and select **Execute**.
6. **Publish it.** n8n now looks for new files every minute.

Add the description before you move the file into the folder. In Google Drive, it is under **File information → Details**. Without one, the caption is the name of the file.

The workflow saves drafts. To schedule posts without a check, open **Caption and networks** and change **When** to `Next free posting time`. If several files arrive together, each one gets its own time.

## How it works

Both workflows make the same requests. If you want to build your own, these are the steps:

1. **`GET /spaces`** gives the id of your workspace.
2. **`GET /spaces/{id}/accounts`** lists your accounts. The workflow keeps the ones on the networks you chose.
3. **`GET /spaces/{id}/queue`** lists your next free posting times.
4. **`POST /media/sign`** gives an address for the upload.
5. **`PUT`** sends the file to that address, with the body set to **n8n Binary File**.
6. **`POST /spaces/{id}/posts`** creates one post for each account.

The [API recipes](/docs/api-recipes) have each request in full. If you use Make instead of n8n, we have [the same recipe for Make](/blog/make-post-google-drive-to-instagram). For posts with several images, see [carousels from a Google Sheet](/blog/instagram-carousel-google-sheets-make-n8n).

## Things you may want to change

- **You have several workspaces.** The workflow uses the first one. For the second, change `data[0].id` to `data[1].id` in **Get accounts**, **Get free posting times** and **Create posts**, where it is in the address and in the body.
- **You have two accounts on one network.** Both get the post. To pick one, add `&& account.id === 310` with your own id after `account.is_active` in **Create posts**.
- **You want to post to Pinterest.** Pinterest needs a board for each post. The [recipe for boards](/docs/api-recipes#pin-to-a-pinterest-board) shows what to add.
- **TikTok posts should not be public.** The workflow sends `PUBLIC_TO_EVERYONE`. You can change it in **Create posts**.
- **Someone has to approve posts.** Use the API key of a person with the **Creator** role. Their posts wait for [approval](/docs/approvals).

## If something fails

| Message                                          | What to do                                                                                     |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `401`                                            | The key is wrong or was rotated. Copy it again, without spaces                                 |
| "Select at least one account."                   | You have no active account on the networks you chose. Connect one in Zilfu                     |
| "The selected mime is invalid."                  | Use JPEG, PNG, WebP, MP4 or MOV. iPhone photos in HEIC have to be converted                    |
| `403` when the file is uploaded                  | The upload address only works for 15 minutes. Run the workflow again                           |
| The post was created, but the network refused it | Open the post in Zilfu to see the reason. [Webhooks](/docs/webhooks) can tell n8n about it too |

## How we tested it

On 24 December 2026, we ran both workflows in n8n 2.50.20 against a test copy of Zilfu, with a photo and a video, as drafts and with posting times. For the Google Drive workflow, we replaced the two Google nodes with a test file, so the connection to Google itself is the one part that we haven't run.
