---
title: Stories
description: Schedule Instagram and Facebook Stories with Zilfu, and see which files work best.
section: Using Zilfu
order: 235
updated_at: 2026-12-26
---

Zilfu can publish a **Story** to Instagram and to a Facebook Page. A Story fills the phone screen and is gone after 24 hours.

## Schedule a Story

1. Open the composer and select an Instagram or Facebook account.
2. If you selected several accounts, open the one you want in the list on the right.
3. At the bottom, under **Publish on Instagram as** or **Publish on Facebook as**, select **Story**.
4. Add one image or one video.
5. Schedule it like any other post.

The preview shows how the file fits the screen, and tells you when its shape does not. A Story shows no text, so the composer asks only for the file.

## Post a Story and a normal post together

Each account has its own choice, so one post can be a Story on Instagram and a normal post on Threads. Every account uses the same file.

## Which files work?

|          | Image                        | Video                                 |
| -------- | ---------------------------- | ------------------------------------- |
| Shape    | 9:16, such as 1080 × 1920 px | 9:16, such as 1080 × 1920 px          |
| Length   |                              | 3 to 60 seconds                       |
| Largest  | 32 MB                        | 100 MB on Instagram, 1 GB on Facebook |
| Quantity | One                          | One                                   |

Other shapes also work, but Instagram and Facebook may crop them or leave empty space around them. Zilfu does not crop for you.

To post several Stories in a row, create one post for each.

## What a Story cannot have

- **Stickers**, such as links, polls, music, mentions, and locations. Instagram and Facebook only offer them in their own apps. If a text or a logo must be on the Story, put it in the image or video.
- A [follow-up comment](/docs/first-comments).
- [Analytics](/docs/analytics) and [inbox](/docs/inbox) comments in Zilfu.

## After it is published

The link to the Story works for 24 hours. Then Zilfu hides it. The post itself stays in your list and calendar.

## From the API or an AI assistant

Set `metadata.post_type` to `story`. See [the recipe](/docs/api-recipes#publish-a-story).

## Common errors

| Message                                                     | What to do                                                  |
| ----------------------------------------------------------- | ----------------------------------------------------------- |
| "A Story needs an image or a video."                        | Add a file                                                  |
| "A Story takes one image or video."                         | Remove the other files, or select **Post** for that account |
| "Only Instagram and Facebook accounts can publish a Story." | Remove the setting, and publish a normal post               |
| "… the maximum is 60s. Trim it and upload it again."        | Shorten the video, or publish it as a normal post           |
| "Facebook could not process the video" or "took too long"   | Export it again as an MP4, then retry                       |
