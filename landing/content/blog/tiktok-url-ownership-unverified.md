---
title: 'TikTok API Error "url_ownership_unverified": How to Fix It'
excerpt: "TikTok only downloads videos and photos from an address that you have proved is yours. See how to verify your domain, and what to do with Google Drive, Airtable or S3."
related:
  - tiktok-api-posts-private
  - n8n-post-to-instagram-linkedin-tiktok
  - can-you-schedule-tiktok-posts
category: Guide
published_at: 2026-12-26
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
  - q: What does "url_ownership_unverified" mean?
    a: "You gave TikTok a link to a video or photo, and the address of that link is not verified for your app. TikTok doesn't download the file. Verify the domain in TikTok's developer portal, or upload the video instead of sending a link."
  - q: Can I verify Google Drive, Dropbox or Airtable links?
    a: "No. You have to add a DNS record to the domain, or put a file at the address, and you can't do that on a domain that belongs to Google, Dropbox or Airtable. Upload the file to TikTok, or copy it to an address of your own first."
  - q: Do I need to verify a domain in Sandbox too?
    a: "Yes, if you send links. TikTok checks the address in Sandbox as well. For a quick test, you can upload the video instead."
  - q: Can I upload photos to TikTok without a verified domain?
    a: "No. For photo posts, TikTok's API only accepts links, so you need a verified address. Only videos can be uploaded."
  - q: I verified my domain and still get the error. Why?
    a: "Look at the exact address of the file. A subdomain such as static.example.com does not cover example.com, and a URL prefix only covers addresses that start with exactly the same text. Also check that you verified it for the same app."
---

This error means that **you sent TikTok a link to a video or photo on an address that you have not proved is yours**. TikTok refuses the link before it downloads anything.

You can fix it in two ways. Verify the address in TikTok's developer portal, or upload the file instead of sending a link. If your file is on Google Drive, Dropbox or Airtable, only the second way works, because you can't verify a domain that belongs to someone else.

> **Key takeaways**
>
> - The error is about the address of the file, not about the file.
> - A domain that you own takes one DNS record to verify.
> - Videos can be uploaded without a domain. Photos can't.
> - The link must start with `https://` and must not redirect.

## What the error looks like

TikTok answers with the HTTP status 403:

```json
{
  "error": {
    "code": "url_ownership_unverified",
    "message": "Please review our URL ownership verification rules..."
  }
}
```

It appears when your request has `"source": "PULL_FROM_URL"`, which tells TikTok to download the file by itself.

## Which fix do you need?

| Where your file is                          | What to do                                                  |
| ------------------------------------------- | ----------------------------------------------------------- |
| On your own domain                          | [Verify the domain](#verify-your-domain)                    |
| On a site where you can only add files      | [Verify a URL prefix](#verify-a-url-prefix)                 |
| Google Drive, Dropbox, Airtable, OneDrive   | [Upload the video](#upload-the-video-instead)               |
| Amazon S3, Cloudflare R2 or another storage | Connect your own domain to it, then verify that domain      |
| Any photo                                   | Put it on your own domain, because photos can't be uploaded |

## Verify your domain

Choose this one if you can change the DNS records of the domain. It covers everything on the domain and its subdomains.

1. Open [TikTok for Developers](https://developers.tiktok.com/apps/) and choose your app.
2. Click **URL properties** at the top. Check that you are in **Production**, then click **Verify properties** and choose **Domain**.
3. Type the domain without `https://`, such as `media.example.com`.
4. TikTok gives you a line of text. Add it as a **TXT record** where you manage the domain.
5. Wait a few minutes and click **Verify**. DNS changes can take longer to appear, so try again later if it fails.

**Verify the highest level you need.** `example.com` also covers `media.example.com`. But `media.example.com` does not cover `example.com`.

## Verify a URL prefix

Choose this one if you can put files on the site but can't change its DNS.

1. In **URL properties**, choose **URL prefix**.
2. Type the start of the address, with `https://` and a slash at the end: `https://example.com/videos/`.
3. Download the small file that TikTok gives you, and put it in that folder. It must open in a browser without a sign-in.
4. Click **Verify**.

TikTok compares the text exactly. With the prefix above, `https://example.com/videos/june/clip.mp4` works. `https://www.example.com/videos/clip.mp4` does not.

## Upload the video instead

This needs no domain. You ask TikTok for an upload address, and then you send the file there. It works for videos only.

**1. Start the upload.** Use the exact size of your file in bytes. This example is a video of 4 MB:

```bash
curl -X POST "https://open.tiktokapis.com/v2/post/publish/video/init/" \
  -H "Authorization: Bearer $TIKTOK_TOKEN" \
  -H "Content-Type: application/json; charset=UTF-8" \
  -d '{
    "post_info": {
      "title": "Hello from the API",
      "privacy_level": "SELF_ONLY",
      "brand_content_toggle": false,
      "brand_organic_toggle": false
    },
    "source_info": {
      "source": "FILE_UPLOAD",
      "video_size": 4000000,
      "chunk_size": 4000000,
      "total_chunk_count": 1
    }
  }'
```

`SELF_ONLY` makes a private post, which is all that TikTok allows until it has reviewed your app. The answer has a `publish_id` and an `upload_url`.

**2. Send the file** within one hour:

```bash
curl -X PUT "$UPLOAD_URL" \
  -H "Content-Type: video/mp4" \
  -H "Content-Range: bytes 0-3999999/4000000" \
  --data-binary @video.mp4
```

The last number of the range is the size, and the one before it is the size minus one.

**Bigger videos.** One piece can be up to 64 MB. Above that, send the video in pieces of 5 to 64 MB, one after the other, and add what is left over to the last piece. `total_chunk_count` is the size of the video divided by the size of a piece, rounded down.

**In n8n:** download the file first, for example with the Google Drive node. Then use two HTTP Request nodes for the two steps above. In the second one, set the body to **n8n Binary File**.

**In Make:** use the Google Drive or Dropbox module to download the file, then two HTTP modules for the two steps above. In the second one, send the file as the body of the request.

## Check the link itself

Verifying is not enough if the link is wrong. TikTok also needs:

- **`https://`** at the start.
- **No redirect.** Short links, and links that send you to another address, fail. Run `curl -I "<your link>"`. The first line should say `200`, not `301` or `302`.
- **No sign-in,** and a link that works until the download ends. TikTok allows up to one hour.

If the address is verified and the download still fails, the status of the post says `video_pull_failed` or `photo_pull_failed`. That is a problem with the link, not with the verification.

## The next error you may see

After you fix this one, many people meet `unaudited_client_can_only_post_to_private_accounts`. Until TikTok has reviewed your app, it can only publish private posts, and only on accounts that are private. We explain it in [why your TikTok posts stay private](/blog/tiktok-api-posts-private).

## Or skip both steps

If you only want to post to your own accounts, you may not need your own TikTok app.

[Zilfu](/channels/tiktok), which we make, has an app that TikTok has reviewed, and its own verified address for files. You upload the video or the photos once, and Zilfu passes them on from there. So there is no domain to verify, and no video to split into pieces. You connect your TikTok account in the browser, and post from the calendar, the [API](/docs/api-recipes), or [n8n](/blog/n8n-post-to-instagram-linkedin-tiktok).

Plans start at $19 a month, with a 7-day trial that needs no card. If you build an app where other people connect their TikTok accounts, you still need your own TikTok app.

## Sources

Checked on 26 December 2026.

- **TikTok.** [How to send files](https://developers.tiktok.com/doc/content-posting-api-media-transfer-guide), [direct post reference](https://developers.tiktok.com/doc/content-posting-api-reference-direct-post), [photo post reference](https://developers.tiktok.com/doc/content-posting-api-reference-photo-post) and [app settings](https://developers.tiktok.com/doc/getting-started-create-an-app).
- **Forums.** Airtable links in [Airtable's forum](https://community.airtable.com/automations-8/verify-url-prefix-for-uploads-to-tiktok-24274) and in [Make's forum](https://community.make.com/t/verify-airtable-url-prefix-for-uploads-to-tiktok/35726).
