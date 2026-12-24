---
title: "Instagram Carousels From Google Sheets With Make or n8n"
excerpt: "Each row of a Google Sheet becomes one Instagram carousel, with the images in order. Steps for Make, a workflow to import for n8n, and fixes for common errors."
related:
  - make-post-google-drive-to-instagram
  - n8n-post-to-instagram-linkedin-tiktok
  - instagram-error-9004-2207052
category: Guide
published_at: 2026-12-24
updated_at: 2026-12-24
read_minutes: 8
author:
  name: Maria
  title: Content Lead
  bio: Maria is the Content Lead at Zilfu, writing about social media scheduling, timing, and strategy.
funnel:
  - landing.features.api
  - landing.features.scheduling
  - landing.features.approvals
faq:
  - q: Why does Make post each image separately instead of as a carousel?
    a: "Make runs the Instagram module once for each image it receives. Put an Array aggregator in front of it, with the module that lists the images as its source, so that Instagram gets all of them together."
  - q: How many images can an Instagram carousel have through the API?
    a: "Up to 10, photos and videos together. The app allows more, but the API does not."
  - q: Do my Google Drive images have to be public?
    a: "No. Make and n8n download them with your own Google account, and send the files to Zilfu. Nobody else needs access."
  - q: In which order do the images appear?
    a: "In the order of the links in the cell. The first link is the cover."
  - q: Can the same row go to LinkedIn or TikTok too?
    a: "Yes. LinkedIn and TikTok show several images as one post. In n8n, write the networks in the Networks column. The Make scenario posts to one account, so n8n is easier for several networks."
---

To post an Instagram carousel from Google Sheets, all images have to reach Instagram in one request. Most scenarios that fail send them one by one, and you get several posts or an error.

This guide starts with the fixes for Make's own Instagram module. Then it shows a setup for Make and n8n where each row of a sheet becomes one carousel. It uses Zilfu, the scheduler we make.

> **Key takeaways**
>
> - Several posts instead of one carousel means that an aggregator is missing or has the wrong source.
> - Put the image links in one cell, separated by commas. Their order is the order of the carousel.
> - Google Drive links work, because the files are copied and not linked.
> - New posts start as drafts.

## Fix a carousel in Make's Instagram module

If you want to keep your scenario as it is, look for your problem here:

| What you see                                                                                                                                                                    | Cause and fix                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Each image becomes its own post](https://community.make.com/t/error-posting-instagram-carousel-in-make-com-each-image-posting-individually-instead-of-a-single-carousel/59752) | Add an **Array aggregator** before the Instagram module. Its **Source Module** is the one that gives one bundle for each image, and its **Target structure type** is the Instagram module's **Files** |
| ["Array has less than 2 items"](https://community.make.com/t/problem-with-instagram-carousel-post-help-needed/49447)                                                            | You mapped one item. Turn on **Map** next to **Files** and choose the whole **Array** from the aggregator. A carousel needs two images or more                                                        |
| ["Missing value of required parameter 'media_type'"](https://community.make.com/t/carousel-image-setup-for-instagram/107170)                                                    | Each item needs a type as well as a link. Set it to image in the aggregator                                                                                                                           |
| Error 9004 or 2207052                                                                                                                                                           | Instagram can't open the link, often because it is a Google Drive link. [This guide](/blog/instagram-error-9004-2207052) explains why                                                                 |

The last one is the hardest to fix, because Instagram has to download each image from a public address. The setup below sends the files instead.

## Prepare the sheet

Make a Google Sheet with these columns in the first row:

| Caption              | Images                         | Networks  | Date             | Status |
| -------------------- | ------------------------------ | --------- | ---------------- | ------ |
| Five tips for spring | The links, separated by commas | Instagram | 2027-01-15 18:00 | Ready  |

- **Images:** open each image in Google Drive, select **Share → Copy link**, and paste all links into one cell. The files can stay private. If Sheets offers to replace a link with a chip, don't accept.
- **Networks and Date:** the n8n workflow reads both. In Make, you choose the account in the scenario, and the date is an extra step.
- **Status:** write `Ready` when the row is finished. It changes to `Done` afterwards, so no row is posted twice.

Instagram [cuts every image to the shape of the first one](https://developers.facebook.com/docs/instagram-platform/content-publishing). Use the same size for all of them, for example 1080 × 1350 pixels.

You also need your Zilfu API key. Open [**Settings → REST APIs**](/settings/api) and select **Copy**. The [free trial](/pricing) is enough to test.

## With n8n: import the workflow

![The carousel workflow in n8n: every hour it gets the next ready row, reads its links, downloads and uploads each image, creates the carousel and marks the row as done](/images/articles/n8n-carousel-from-google-sheet.webp)

1. **Import it.** In n8n, create a workflow, open the menu with the three dots, and choose **Import → From URL**. Or [download the file](/n8n/carousel-from-google-sheet.json).

   ```text
   https://zilfu.app/n8n/carousel-from-google-sheet.json
   ```

2. **Connect Google.** Pick your sheet in **Get next ready row** and in **Mark row as done**. Then connect Google Drive in **Download image**.
3. **Add your Zilfu key.** Open **Get workspace**, create a **Bearer Auth** credential with the key, and pick it in the three other nodes with a red mark.
4. **Set your time zone** in the workflow's settings. n8n reads the dates in that zone, and on your own server it may be New York.
5. **Test it.** Leave **Date** empty in one row, set its status to `Ready`, and select **Execute**. The carousel appears in Zilfu as a draft.
6. **Publish it.** Once an hour, the workflow takes the first row that is ready.

What happens to a row depends on its date:

| Date                                                       | Result                  |
| ---------------------------------------------------------- | ----------------------- |
| In the future                                              | Scheduled for that time |
| Empty, in the past, or not written like `2027-01-15 18:00` | Saved as a draft        |

In **Networks**, you can write several, such as `Instagram, LinkedIn, TikTok`. If it is empty, only Instagram gets the post.

> **Good to know:** if your images are on a normal website and not in Google Drive, replace **Download image** with an **HTTP Request** node. Set the URL to `{{ $json.link }}`, the response format to **File**, and the output field to `Image`. Give it the same name.

## With Make: build the scenario

| #   | Module                         | What it does                            |
| --- | ------------------------------ | --------------------------------------- |
| 1   | Google Sheets → Search Rows    | Finds the next row that is ready        |
| 2   | Flow Control → Iterator        | Splits the cell into one link at a time |
| 3   | Google Drive → Download a File | Gets the image                          |
| 4   | HTTP → Make a request          | Asks Zilfu for an upload address        |
| 5   | HTTP → Make a request          | Uploads the image                       |
| 6   | Tools → Text aggregator        | Puts all images back together           |
| 7   | HTTP → Make a request          | Creates the carousel                    |
| 8   | Google Sheets → Update a Row   | Changes the status to `Done`            |

Before you start, get your workspace id and the id of your Instagram account. Our [Google Drive recipe](/blog/make-post-google-drive-to-instagram#before-you-start) shows how, and how to save your key in Make.

### 1. Find the next row

Add **Google Sheets → Search Rows**. Pick your sheet, set the filter to **Status** equal to `Ready`, and set **Limit** to `1`. One row at a time keeps the images of different posts apart.

### 2. Split the links

Add **Flow Control → Iterator** with this as the array. **Images** is the column from module 1:

```text
{{split(Images; ",")}}
```

Run the scenario once, so that Make knows the iterator's **Value**.

### 3. Download each image

Add **Google Drive → Download a File**, and choose to enter the file ID yourself. This formula takes the ID out of the link:

```text
{{get(split(trim(Value); "/"); 6)}}
```

### 4. Ask for an upload address

Add **HTTP → Make a request**:

- **Authentication type:** API key, with your Zilfu key
- **URL:** `https://app.zilfu.app/api/media/sign`
- **Method:** POST
- **Headers:** `Accept` with `application/json`
- **Body content type:** application/x-www-form-urlencoded
- **Field:** key `mime`, value `image/jpeg`. For PNG files, use `image/png`
- **Parse response:** Yes

### 5. Upload the image

Add another **HTTP → Make a request**:

- **Authentication type:** No authentication
- **URL:** `upload_url` from module 4
- **Method:** PUT
- **Body content type:** Custom
- **Content type value:** the same type as in module 4
- **Body content:** the **Data** from module 3

### 6. Put the images back together

Add **Tools → Text aggregator**. This is the step that makes it one carousel:

- **Source Module:** the Iterator, module 2
- **Row separator:** Other, with `&` as the separator
- **Text:** the line below. **Position** is the iterator's **Bundle order position**, and **url** comes from module 4

```text
items[0][main][media][{{Position}}][url]={{encodeURL(url)}}&items[0][main][media][{{Position}}][type]=image
```

### 7. Create the carousel

Add the last **HTTP → Make a request**:

- **Authentication type:** API key
- **URL:** `https://app.zilfu.app/api/spaces/42/posts`, with your workspace id
- **Method:** POST
- **Headers:** `Accept` with `application/json`
- **Body content type:** Custom
- **Content type value:** `application/x-www-form-urlencoded`
- **Body content:** the line below, on one line and without spaces around the `&`
- **Parse response:** Yes

```text
space_id=42&is_draft=1&items[0][account_id]=310&items[0][social]=instagram&items[0][main][content]={{encodeURL(Caption)}}&{{text}}
```

Replace `42` with your workspace id and `310` with the id of your Instagram account. **Caption** comes from module 1 and **text** from module 6. `encodeURL` keeps line breaks, emojis and quotes in the caption intact.

### 8. Mark the row as done

Add **Google Sheets → Update a Row**. Map the **Row number** from module 1, and write `Done` in **Status**.

### Schedule instead of saving drafts

When your drafts look right, replace `is_draft=1` in module 7 with this, using your own time zone:

```text
at={{formatDate(parseDate(Date; "YYYY-MM-DD HH:mm"; "Europe/Rome"); "x")}}
```

In module 1, set **Date and time render option** to **Formatted string**, and add a second condition to the filter: **Date** exists. A date in the past goes out within a minute or so.

> **Good to know:** don't skip that condition. If `at` is empty and there is no `is_draft`, the post goes out at once.

## What to expect on Make's free plan

Every check costs one credit, even when no row is ready. Once an hour is about 730 of the 1,000 free credits a month. Each image needs three more, one for each of modules 3 to 5, so a carousel with five images uses over 15. Check less often, or run the scenario by hand after you fill in the sheet.

Files can be up to 5 MB each on the free plan.

## If something fails

| What you see                      | What to do                                                                               |
| --------------------------------- | ---------------------------------------------------------------------------------------- |
| The same row fails every hour     | It stays `Ready` until it works. Fix it, or clear its status so that the next row can go |
| "Every image must be a full link" | The cell has a file name or a chip instead of a link. Paste the links again as text      |
| "File not found" in Google Drive  | You connected a Google account that can't open this image                                |
| "The selected mime is invalid."   | Use JPEG, PNG or WebP. iPhone photos in HEIC have to be converted                        |
| `403` when an image is uploaded   | The type is not the one you asked for in the step before                                 |
| Instagram refuses the shape       | Images have to be between 4:5 (portrait) and 1.91:1 (landscape)                          |

## How we tested it

On 24 December 2026, we ran the n8n workflow in n8n 2.50.20 against a test copy of Zilfu: with one, two and three images, with and without a date, and for Instagram, LinkedIn and TikTok together. We checked that the images arrive in the right order. For Google Sheets and Google Drive we used stand-ins, so those connections are the part we haven't run.

For Make, we sent the same requests to Zilfu with a script, with quotes, emojis and line breaks in the caption. We have not run the scenario in Make itself.

## Sources

Checked on 24 December 2026.

- **Instagram.** [Publishing carousels](https://developers.facebook.com/docs/instagram-platform/content-publishing).
- **Make.** [Google Sheets modules](https://apps.make.com/google-sheets-modules), [text functions](https://help.make.com/text-and-binary-functions?hl=en), [text aggregators](https://academy-content.make.com/courses/make-basics-aggregators/03-text-aggregators-in-action) and [iterators](https://academy-content.make.com/courses/make-intermediate-json-arrays/03-aggregating-an-array-from-bundles).
- **Forums.** Make users on [separate posts](https://community.make.com/t/error-posting-instagram-carousel-in-make-com-each-image-posting-individually-instead-of-a-single-carousel/59752), [arrays with one item](https://community.make.com/t/problem-with-instagram-carousel-post-help-needed/49447) and [the missing type](https://community.make.com/t/carousel-image-setup-for-instagram/107170).
- **Zilfu.** [API recipes](/docs/api-recipes) and [media limits](/docs/media).
