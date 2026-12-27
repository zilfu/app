---
title: Make
description: Create posts from a Make scenario with its HTTP module, from text, Google Drive files, or a Google Sheet.
section: Automations
order: 570
updated_at: 2026-12-27
---

In Make, you call Zilfu with the module **HTTP → Make a request**. It is included in every Make account.

You need your [Zilfu API key](/docs/automations#before-you-start). Files can be up to 5 MB on Make's free plan, and up to 100 MB on Core.

## Save your key and find your ids

You do this once. Make keeps the key for all your scenarios.

1. In a new scenario, add **HTTP → Make a request** with these settings:

   | Setting             | Value                                                                                                       |
   | ------------------- | ----------------------------------------------------------------------------------------------------------- |
   | Authentication type | API key                                                                                                     |
   | Key                 | `Bearer`, a space, and your Zilfu key. Choose **In the header**, with `Authorization` as the parameter name |
   | URL                 | `https://app.zilfu.app/api/spaces`                                                                          |
   | Method              | GET                                                                                                         |
   | Headers             | `Accept` with the value `application/json`                                                                  |
   | Parse response      | Yes                                                                                                         |

2. Run it. Write down the `id` of your workspace.
3. Change the URL to `https://app.zilfu.app/api/spaces/42/accounts`, with your workspace id instead of `42`, and run it again.
4. Write down the `id` and the `social` of each account you want to post to.

Then delete this module.

## Post text from any app

Start with any trigger, such as a new row in a sheet or a new article in an RSS feed. Then add **HTTP → Make a request**:

- **Authentication type:** API key, the one you saved
- **URL:** `https://app.zilfu.app/api/spaces/42/posts`, with your workspace id
- **Method:** POST
- **Headers:** `Accept` with the value `application/json`
- **Body content type:** application/x-www-form-urlencoded
- **Parse response:** Yes

Add these fields:

| Key                       | Value                                        |
| ------------------------- | -------------------------------------------- |
| `space_id`                | Your workspace id                            |
| `is_draft`                | `1`                                          |
| `items[0][account_id]`    | The id of your account                       |
| `items[0][social]`        | Its network, for example `linkedin`          |
| `items[0][main][content]` | The text of the post, from the module before |

For a second account, add the three `items` fields again with `items[1]`, and so on.

Instagram, TikTok, and Pinterest need a photo or video. For those, use the next recipe.

## Post new files from Google Drive

This scenario has five modules:

| #   | Module                                 | What it does                     |
| --- | -------------------------------------- | -------------------------------- |
| 1   | Google Drive → Watch Files in a Folder | Starts when there is a new file  |
| 2   | Google Drive → Download a File         | Gets the file                    |
| 3   | HTTP → Make a request                  | Asks Zilfu for an upload address |
| 4   | HTTP → Make a request                  | Uploads the file                 |
| 5   | HTTP → Make a request                  | Creates the posts                |

**Modules 1 and 2.** Choose the folder in module 1. In module 2, map the file ID from module 1.

**Module 3.** Use the same settings as in [Post text from any app](#post-text-from-any-app), with two differences:

- **URL:** `https://app.zilfu.app/api/media/sign`
- **Fields:** only `mime`, with the **MIME type** from module 1

Run the scenario once now. Make then knows the two addresses in the answer, `upload_url` and `url`.

**Module 4.** This one sends the file:

- **Authentication type:** No authentication
- **URL:** `upload_url` from module 3
- **Method:** PUT
- **Body content type:** Custom
- **Content type value:** the **MIME type** from module 1
- **Body content:** the **Data** from module 2

**Module 5.** Use the settings and fields from [Post text from any app](#post-text-from-any-app), and add the file:

| Key                              | Value                                     |
| -------------------------------- | ----------------------------------------- |
| `items[0][main][media][0][url]`  | `url` from module 3                       |
| `items[0][main][media][0][type]` | `image`, `video`, or `document` for a PDF |
| `items[0][main][media][0][name]` | The name of the file, for a PDF           |

Two networks need one more field:

- **TikTok:** `items[0][metadata][privacy_level]` with `PUBLIC_TO_EVERYONE`. Without it, only you can see the post.
- **Pinterest:** `items[0][metadata][board_id]`. See how to [find a board](/docs/api-recipes#pin-to-a-pinterest-board).

[Post from Google Drive to Instagram with Make](/blog/make-post-google-drive-to-instagram) goes through each module in more detail.

## Post carousels from a Google Sheet

Each row of the sheet becomes one carousel. This scenario has eight modules, because it has to split the image links and put them back together. Follow the [carousel guide for Make](/blog/instagram-carousel-google-sheets-make-n8n#with-make-build-the-scenario).

## Schedule instead of saving drafts

Remove `is_draft` from the last module. Then:

- **To post right away,** add nothing.
- **To post at a fixed time,** add `at` with the time in milliseconds: `{{formatDate(your date; "x")}}`.
- **To use your next free posting time,** add a GET request to `https://app.zilfu.app/api/spaces/42/queue` before the last module. Map the first `timestamp_ms` as `at`. You need [posting times](/docs/scheduling#set-up-posting-times) for this.

> If `at` is empty and there is no `is_draft`, the post goes out at once.

## If something fails

| What you see                                | What to do                                                                          |
| ------------------------------------------- | ----------------------------------------------------------------------------------- |
| `401`                                       | The key is wrong, or `Bearer` and the space in front of it are missing              |
| "The selected mime is invalid."             | Use JPEG, PNG, WebP, MP4, MOV, or PDF. Google Docs files and HEIC photos don't work |
| `403` in module 4                           | The type is not the one you sent in module 3, or more than 15 minutes have passed   |
| "The is draft field must be true or false." | Write `1`, not `true`                                                               |
| Make says the file is too big               | The file is over the limit of your Make plan                                        |
