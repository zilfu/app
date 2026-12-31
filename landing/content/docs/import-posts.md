---
title: Importing posts
description: Bring your scheduled posts to Zilfu from Hootsuite, Metricool, or a spreadsheet with a CSV file.
section: Using Zilfu
order: 215
updated_at: 2026-12-27
---

You can move your planned posts to Zilfu with one CSV file. Zilfu copies the images and videos too.

You need a [role](/docs/team#roles) that can create posts.

## Before you start

- [Connect the accounts](/docs/accounts) you post to.
- Export your calendar from the other tool as **CSV**.
  - In Hootsuite, open the calendar, select **Export**, then **CSV**, and choose dates that cover all planned posts. Drafts without a time are not in the file.
- Import the file soon. The media links in an export often stop working after some days. In a Hootsuite export, they work for 7 days.

## Import a file

1. Open [Posts](/posts) and select **Import**.
2. Drop your file on the page, or select it.
3. **Accounts**: choose where the posts go. Zilfu selects an account only when it is sure.
4. **Dates**: choose the timezone your old tool used. If a date can be read in two ways, such as 03/02/2027, choose if the day or the month comes first.
5. **Columns**: Zilfu recognizes most of them. Open this part to change what a column is used for.
6. Compare the first posts in the list with your old calendar. **To fix** shows the rows with a mistake, and **Left out** the ones Zilfu skips.
7. Choose **Schedule the posts** or **Save everything as drafts**, then select **Import** at the top.

You can close the page while Zilfu copies the files. The posts that go out first are imported first.

> Delete the posts in your old tool, or stop them there. Otherwise they are published twice.

## What is imported

| In your file      | In Zilfu                                                              |
| ----------------- | --------------------------------------------------------------------- |
| Date and time     | The time the post goes out. A post without a date becomes a draft     |
| Text              | The text of the post                                                  |
| Images and videos | Files, copied from their links                                        |
| Network, account  | The account you choose                                                |
| Link              | Added at the end of the text. On Pinterest, it is the link of the pin |
| Title             | The title on YouTube and Pinterest                                    |
| First comment     | A [follow-up comment](/docs/first-comments), 45 minutes later         |
| Draft or status   | Drafts and posts without approval become drafts                       |

Everything else is left out, such as tags, campaigns, and alt texts.

Rows with the same text, time, and media become one post for several accounts.

These rows are left out:

- Posts that are already published, or whose time has passed.
- Posts that are already in Zilfu, so you can import the same file again.
- Posts that a network would refuse, such as a text that is too long for Threads.

The page shows the reason for each row.

YouTube videos are imported as **Private**. Pinterest posts need a board, which you choose on the page.

## Use your own spreadsheet

Select **Download an example** on the import page to see a file that works. Only the text is required. Names of columns can be different, because you choose what each one is used for.

In Excel, Numbers, or Google Sheets, save or download the file as **CSV**. Write the time next to the date, such as `2027-01-31 09:30`, or in its own column.

Put a public link to each image or video in the file. The link must open the file itself, not a page that shows it. Separate several links with a space or a comma.

## Limits

| What            | Limit                                                        |
| --------------- | ------------------------------------------------------------ |
| File            | CSV, up to 10 MB                                             |
| Posts           | 1,000 in one import. Import the same file again for the rest |
| Images, videos  | The same as in [Media](/docs/media)                          |
| Scheduled posts | The monthly number of your plan. Drafts don't count          |

If you can't publish yourself, the posts are sent for [approval](/docs/approvals).

## Undo an import

Open the import under **Recent imports** and select **Undo import**. This stops the import and deletes its posts, also the ones you have edited since. Posts that are already live stay. Zilfu lists your last 5 imports, for up to 30 days.

You need a [role](/docs/team#roles) that can delete posts.
