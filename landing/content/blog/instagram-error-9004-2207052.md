---
title: "Instagram Errors 9004 and 2207052: How to Fix Them"
excerpt: "Instagram could not download your file, often because it is a Google Drive link. Test the link with one command, then pick the fix that suits your workflow."
related:
  - instagram-error-2207026
  - instagram-api-access
  - automate-instagram-posting
category: Guide
published_at: 2026-12-24
updated_at: 2026-12-26
read_minutes: 6
author:
  name: Maria
  title: Content Lead
  bio: Maria is the Content Lead at Zilfu, writing about social media scheduling, timing, and strategy.
funnel:
  - landing.features.api
  - landing.features.scheduling
  - landing.agents
faq:
  - q: What is Instagram error 2207052?
    a: 'It means that Instagram could not download your photo or video from the link you gave it. Meta''s message is "The media could not be fetched from this uri". The number 2207052 is the detailed code, and 9004 is the general one it belongs to.'
  - q: What does "Only photo or video can be accepted as media type" mean?
    a: "Instagram opened your link and did not get an image or a video. Usually it got a web page, such as Google Drive's preview or a sign-in page. It is another message for error 9004, and the fix is the same: use a direct link to the file."
  - q: Do Google Drive links work with the Instagram API?
    a: "Not reliably. Some people still post from Drive, but many get error 9004 or 2207052, even with a public file and a direct download link. Copy the file to a normal web host first and use that link."
  - q: Do Dropbox links work with the Instagram API?
    a: "Sometimes. Several people fixed the error by moving from Google Drive to Dropbox with `?dl=1` at the end of the link. It is a share link and not a file host, so it may stop working."
  - q: Why does the same link work for Facebook but not for Instagram?
    a: "They can fetch the file in different ways, and Instagram has stricter rules about the file. An image has to be a JPEG, for example. A link that works on one is no proof that it works on the other."
  - q: Can I send the file to Instagram without a link?
    a: "Only for videos, and only if your app uses Facebook Login for Business. Meta calls this a resumable upload. Images always need a link."
---

Errors 9004 and 2207052 mean that **Instagram could not download your file from the link you gave it**. When you post through the API, you send a link, and Meta's servers fetch the file themselves. If they get a web page, a sign-in screen or nothing at all, the post fails.

The most common cause is a Google Drive link. To fix it, copy the file to a host that gives a direct, public link, and use that one.

> **Key takeaways**
>
> - The link must open the file itself, for anyone, without a sign-in.
> - Google Drive links are not reliable, even when the file is shared with everyone.
> - One `curl` command shows you what Instagram gets.
> - If the link is fine, check the file: images must be JPEG.

## What the messages look like

The same problem has several messages, depending on the tool:

```text
The media could not be fetched from this uri: https://…
Only photo or video can be accepted as media type. (9004, OAuthException)
Media upload has failed with error code 2207052
Media download has failed. The media URI doesn't meet our requirements.
```

## Test your link

Run this with your own link. It asks for the file the way Meta's servers do:

```bash
curl -sL -o /dev/null \
  -A "facebookexternalhit/1.1" \
  -w "%{http_code} %{content_type} %{size_download}\n" \
  "https://example.com/video.mp4"
```

A good link gives `200`, the type of the file and its size in bytes:

```text
200 video/mp4 3341650
```

| You get                             | What it means                                     | What to do                                               |
| ----------------------------------- | ------------------------------------------------- | -------------------------------------------------------- |
| `200 image/jpeg` or `200 video/mp4` | The link works                                    | Check the file, further down this page                   |
| `200 text/html`                     | The link opens a web page, not the file           | Use a direct link, or another host                       |
| `200 application/octet-stream`      | The host does not say what kind of file it is     | Set the right content type on the host                   |
| `401` or `403`                      | The file is private, or the host blocks Meta      | Make it public, and allow `facebookexternalhit`          |
| `404`                               | The file is gone, or a temporary link has expired | Create a new link that lasts until the post is published |

No terminal? Open the link in a private browser window. You should see only the photo or the video, with no page around it. This does not show you if the host blocks Meta.

## Why Google Drive links fail

A Google Drive share link opens a page with a preview of the file. The "direct download" version is better, but it still goes through redirects, and Google can answer with a page instead of the file:

- For files over 100 MB, Google can't scan for viruses and may show a warning first.
- For files that many people open, Google can [limit downloads](https://support.google.com/drive/answer/2423534?hl=en) for up to 24 hours.

People have reported these errors in the [Make](https://community.make.com/t/media-upload-has-failed-with-error-code-2207052-instagram-reels/88655) and [n8n](https://community.n8n.io/t/instagram-facebook-graph-api-google-drive-links-are-no-longer-accepted-resolved/165635) forums since 2025, with links that had worked before. Some still post from Drive without trouble. That is what makes it hard to trust: a workflow can run for weeks and then stop.

## How to fix it

Keep Google Drive as the place where you store your files. Just add a step that copies the file somewhere else before you post.

### Option 1: Copy the file to a file host

Any host that gives a public link to the file itself will do:

- **Cloudinary**, with its "Upload a Resource" step in Make. This [fixed it](https://community.make.com/t/media-upload-has-failed-with-error-code-2207052-instagram-reels/88655?page=2) for one person who kept Drive as the source.
- **Amazon S3, Cloudflare R2** or similar storage, with a public address.
- **Your own website**, by FTP or in the WordPress media library.

In Make or n8n, the order is: download from Drive, upload to the host, then give the new link to the Instagram step.

### Option 2: Try Dropbox

Change the end of the Dropbox link to `?dl=1`. Several people report that this works. It is quick, but it is still a share link, so don't build something important on it.

### Option 3: Send the video directly

Meta also accepts a video without a link, through a [resumable upload](https://developers.facebook.com/documentation/instagram-platform/content-publishing/resumable-uploads). It needs an app with Facebook Login for Business, and it does not work for images. It is worth it only if you write your own code.

### Option 4: Upload the file to a scheduling tool

If you want to publish and not maintain a file host, let a tool hold the file. With [Zilfu](/channels/instagram), which we make, you upload the photo or video itself, so there is no link that can break. Zilfu keeps the file and gives Instagram a direct link when the post goes out. It also turns PNG and WebP images into JPEG for Instagram.

From an automation, download the file from Drive and send it to our API. The [recipe for posting with media](/docs/api-recipes) shows the requests. The API is on every plan, from $19 a month, with a 7-day trial that needs no card.

## The link works, but the post still fails

- **The image is not a JPEG.** Instagram's API accepts JPEG only. Convert PNG, WebP and HEIC files first.
- **The image has the wrong shape or size.** It must be between 4:5 and 1.91:1, and 8 MB or less.
- **Your firewall blocks Meta.** Cloudflare's bot protection, hotlink protection or `robots.txt` can stop `facebookexternalhit`. Add an exception for it.
- **The link expires too early.** Signed links often last only minutes. Instagram fetches the file when you create the post, so the link has to work then.
- **The host is slow.** If the download takes too long, you get error 2207003. Use a faster host or a smaller file.
- **It was a short problem at Meta.** Try again with a new container. If a good link fails twice, the cause is something else.

Some people fixed 2207052 by converting the video with CloudConvert. That gives you a new file and a new link at once, so it helps in both cases. If your link is fine and the video still fails, read [how to fix error 2207026](/blog/instagram-error-2207026), which is about the video itself.

## Related errors

| Code    | Message                                      | What to do                                           |
| ------- | -------------------------------------------- | ---------------------------------------------------- |
| 2207003 | It takes too long to download the media      | Use a faster host or a smaller file                  |
| 2207004 | The image is too large to download           | Keep it under 8 MB                                   |
| 2207009 | The image's aspect ratio cannot be published | Crop it to between 4:5 and 1.91:1                    |
| 2207020 | The media has expired                        | Create a new container and publish it in 24 hours    |
| 2207026 | The video format is not supported            | [Convert the video](/blog/instagram-error-2207026)   |
| 2207027 | The media is not ready for publishing        | [Wait until it is ready](/blog/instagram-error-9007) |

Meta has the [full list of codes](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/error-codes).

## Sources

Checked on 24 December 2026.

- **Meta.** [Error codes](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/error-codes), [content publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/), [image and Reel rules](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media) and [Meta's web crawlers](https://developers.facebook.com/docs/sharing/webmasters/web-crawlers).
- **Google.** [Virus scans in Drive](https://support.google.com/drive/answer/141702) and [download limits](https://support.google.com/drive/answer/2423534?hl=en).
- **Ayrshare.** [When Meta is blocked from your files](https://www.ayrshare.com/docs/help-center/technical-support/meta-media-crawler-blocked.md).
- **Forums.** The [Make thread on 2207052](https://community.make.com/t/media-upload-has-failed-with-error-code-2207052-instagram-reels/88655), the [Make thread on 9004](https://community.make.com/t/instagram-create-a-post-photo-module-giving-failure-when-using-google-drive-url/78747) and the [n8n thread](https://community.n8n.io/t/instagram-facebook-graph-api-google-drive-links-are-no-longer-accepted-resolved/165635).
