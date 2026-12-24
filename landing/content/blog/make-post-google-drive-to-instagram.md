---
title: "Post From Google Drive to Instagram With Make"
excerpt: "Google Drive links often fail in Make's Instagram module. This scenario sends the file itself, so it works for Instagram, LinkedIn, TikTok and more."
related:
  - n8n-post-to-instagram-linkedin-tiktok
  - instagram-error-9004-2207052
  - instagram-error-2207026
category: Guide
published_at: 2026-12-24
updated_at: 2026-12-24
read_minutes: 7
author:
  name: Maria
  title: Content Lead
  bio: Maria is the Content Lead at Zilfu, writing about social media scheduling, timing, and strategy.
funnel:
  - landing.features.api
  - landing.features.scheduling
  - landing.features.approvals
faq:
  - q: Why does my Google Drive link fail in Make's Instagram module?
    a: 'Instagram downloads the file from the link itself, and Google Drive often answers with a web page instead of the file. You then get error 9004 or 2207052. Our <a href="/blog/instagram-error-9004-2207052">guide to these errors</a> explains it. This scenario avoids the problem, because it sends the file and not a link.'
  - q: Does this work on Make's free plan?
    a: "Yes, for files up to 5 MB, which is enough for photos. For most videos you need a paid plan: Core allows files up to 100 MB. Set the scenario to run once an hour or less, because every check uses a credit."
  - q: Can I post videos and Reels?
    a: "Yes. Send MP4 or MOV, and set the type of the file to video. On Instagram, a single video becomes a Reel."
  - q: Can I post to TikTok with Make this way?
    a: "Yes. Add your TikTok account to the last module, with its privacy level. You don't need your own TikTok app, because Zilfu's app has passed TikTok's audit."
  - q: Can I use Dropbox or OneDrive instead of Google Drive?
    a: "Yes. Replace the first two modules with the ones that watch a folder and download a file in Dropbox or OneDrive. The other three stay the same."
---

To post files from Google Drive to Instagram with Make, send the file itself instead of a Drive link. Instagram often can't open Drive links, and the post fails with [error 9004 or 2207052](/blog/instagram-error-9004-2207052).

This scenario has five modules. It watches a Drive folder, copies each new file to Zilfu, the scheduler we make, and creates the posts there. The same file can go to Instagram, LinkedIn, TikTok, Facebook, Threads and X.

> **Key takeaways**
>
> - Make downloads the file from Drive and uploads it, so no public link is needed.
> - You only use modules that every Make account has: Google Drive and HTTP.
> - The posts start as drafts, so you can check them first.
> - On Make's free plan, files can be up to 5 MB.

## The scenario

| #   | Module                                 | What it does                     |
| --- | -------------------------------------- | -------------------------------- |
| 1   | Google Drive → Watch Files in a Folder | Starts when there is a new file  |
| 2   | Google Drive → Download a File         | Gets the file from Drive         |
| 3   | HTTP → Make a request                  | Asks Zilfu for an upload address |
| 4   | HTTP → Make a request                  | Uploads the file                 |
| 5   | HTTP → Make a request                  | Creates the posts                |

## Before you start

You need three things from Zilfu. The [free trial](/pricing) is enough to test, and you don't need a card.

**1. Your API key.** Open [**Settings → REST APIs**](/settings/api) and select **Copy**.

**2. The id of your workspace.** In a new Make scenario, add **HTTP → Make a request**:

- **Authentication type:** API key. Create one with `Bearer`, a space and your Zilfu key as the **Key**, **In the header** as the placement, and `Authorization` as the parameter name
- **URL:** `https://app.zilfu.app/api/spaces`
- **Method:** GET
- **Headers:** name `Accept`, value `application/json`
- **Parse response:** Yes

Run it once. The output lists your workspaces, each with its `id`.

**3. The ids of your accounts.** Change the URL to `https://app.zilfu.app/api/spaces/42/accounts`, with your workspace id instead of `42`, and run it again. Write down the `id` of each account you want to post to, and its `social`, such as `instagram`.

Then remove this module. The API key stays saved in Make.

## Build it

### 1. Watch the folder

Add **Google Drive → Watch Files in a Folder**. Connect your account, set **Watch Files** to **By Created Time**, and choose the folder.

> **Good to know:** if your Google address ends in `@gmail.com`, Make asks for your own Google Cloud OAuth client. [Make's instructions](https://apps.make.com/google-drive) list the steps. You only do this once. Publish the client afterwards, because in testing mode the connection stops every week.

### 2. Download the file

Add **Google Drive → Download a File**. Under **File ID**, map the file ID from module 1.

### 3. Ask for an upload address

Add **HTTP → Make a request**:

- **Authentication type:** API key, the one you created
- **URL:** `https://app.zilfu.app/api/media/sign`
- **Method:** POST
- **Headers:** `Accept` with `application/json`
- **Body content type:** application/x-www-form-urlencoded
- **Field:** key `mime`, with the **MIME type** from module 1 as the value
- **Parse response:** Yes

The answer has two addresses. You need `upload_url` in the next module, and `url` in the last one. Run the scenario once now, so that Make knows both.

### 4. Upload the file

Add another **HTTP → Make a request**:

- **Authentication type:** No authentication. The address already contains the permission
- **URL:** `upload_url` from module 3
- **Method:** PUT
- **Body content type:** Custom
- **Content type value:** the **MIME type** from module 1
- **Body content:** the **Data** from module 2

In the older version of the HTTP module, these fields are called **Body type: Raw**, **Content type** and **Request content**.

### 5. Create the posts

Add the last **HTTP → Make a request**:

- **Authentication type:** API key
- **URL:** `https://app.zilfu.app/api/spaces/42/posts`, with your workspace id
- **Method:** POST
- **Headers:** `Accept` with `application/json`
- **Body content type:** application/x-www-form-urlencoded
- **Parse response:** Yes

Then add these fields:

| Key                              | Value                                               |
| -------------------------------- | --------------------------------------------------- |
| `space_id`                       | Your workspace id                                   |
| `is_draft`                       | `1`                                                 |
| `items[0][account_id]`           | The id of your Instagram account                    |
| `items[0][social]`               | `instagram`                                         |
| `items[0][main][content]`        | The caption, for example the **Name** from module 1 |
| `items[0][main][media][0][url]`  | `url` from module 3                                 |
| `items[0][main][media][0][type]` | `image`, or `video` for a video                     |

This works better than JSON here. Quotes and line breaks in a caption can't break the request.

If your folder has both photos and videos, use this formula as the type, with the MIME type from module 1:

```text
{{if(contains(MIME type; "video"); "video"; "image")}}
```

## Add more networks

For each account, add the same five `items` fields with the next number: `items[1]`, `items[2]` and so on. They can all use the same `url`.

- **TikTok:** also add `items[1][metadata][privacy_level]` with `PUBLIC_TO_EVERYONE`. Without it, only you can see the post.
- **Pinterest:** also add `items[1][metadata][board_id]`. The [API recipes](/docs/api-recipes#pin-to-a-pinterest-board) show how to find it.

This scenario posts one file at a time. For several images in one post, see [carousels from a Google Sheet](/blog/instagram-carousel-google-sheets-make-n8n).

## Schedule the posts instead of saving drafts

When your drafts look right, decide what should happen next:

- **Post right away:** remove `is_draft`.
- **Post at a fixed time:** remove `is_draft` and add `at`, the time in milliseconds. In Make, that is `{{formatDate(your date; "x")}}`.
- **Use your next free posting time:** before the last module, add a GET request to `https://app.zilfu.app/api/spaces/42/queue`. Remove `is_draft`, and map the first `timestamp_ms` as `at`. You need [posting times](/docs/scheduling#set-up-posting-times) for this.

> **Good to know:** if `at` is empty and there is no `is_draft`, the post goes out at once. Check that your posting times are set before you switch.

## How often should it run?

Every check uses one credit in Make, even when the folder has no new file. At every 15 minutes, that is about 2,900 credits a month, and the free plan has 1,000. Once an hour uses about 730.

Each new file uses one more credit for each of the other four modules.

## If something fails

| What you see                    | What to do                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `401`                           | The key is wrong, or `Bearer` and the space in front of it are missing                                  |
| "The selected mime is invalid." | Use JPEG, PNG, WebP, MP4 or MOV. Google Docs files and HEIC photos don't work                           |
| `403` in module 4               | The content type is not the one you sent in module 3, or more than 15 minutes have passed               |
| Make says the file is too big   | The file is over the limit of your Make plan: 5 MB on Free, 100 MB on Core, 250 MB on Pro               |
| Instagram error 2207026         | The video has a format that Instagram doesn't accept. [Convert it first](/blog/instagram-error-2207026) |

## Sources

Checked on 24 December 2026.

- **Make.** [Google Drive modules](https://apps.make.com/google-drive-modules), [HTTP modules](https://apps.make.com/http), [API keys](https://apps.make.com/api-key-authentication-type), [file sizes](https://help.make.com/working-with-files) and [credits](https://academy-content.make.com/courses/make-foundation-operations-credits/05-using-credits-effectively-in-scenarios/).
- **Zilfu.** [API quickstart](/docs/api-quickstart) and [API recipes](/docs/api-recipes).
