---
title: "Instagram Error 2207026: Video Format Not Supported"
excerpt: "Your MP4 can still be the wrong kind of MP4. See what Instagram accepts in a Reel, check your file with one command, and convert it so that it goes through."
related:
  - instagram-error-9004-2207052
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
  - landing.features.scheduling
  - landing.features.api
  - landing.agents
faq:
  - q: What is Instagram error 2207026?
    a: 'It means that Instagram downloaded your file but could not accept the video. Meta''s message is "The video format is not supported". The general code that comes with it is 352.'
  - q: My video is an MP4. Why does Instagram say the format is not supported?
    a: "MP4 is only the container. Inside it, the video must be H.264 or HEVC and the sound must be AAC. The size, frame rate, length and structure of the file count too. An MP4 with AV1 video or a width of 3840 px can fail."
  - q: What video format does the Instagram API accept?
    a: "An MP4 or MOV file with H.264 or HEVC video and AAC sound, up to 1920 px wide, 23 to 60 frames a second, 3 seconds to 15 minutes long, and 300 MB or less."
  - q: How do I convert a video for Instagram Reels?
    a: "Use the free app HandBrake with an H.264 preset at 1080p, or the `ffmpeg` command in this guide. Both make a new MP4 that fits Instagram's rules."
  - q: What is the difference between errors 2207026 and 2207052?
    a: "2207052 means that Instagram could not download the file, so the link is the problem. 2207026 means that it got something it could not accept as a video, so check the file first."
---

Error 2207026 means that **Instagram got your file but can't use it as a video**. The full message is "The video format is not supported". The usual advice is to send an MP4 or a MOV. If yours already is one, the problem is inside the file: how the picture and sound are stored, the size, or the frame rate.

The quickest fix is to convert the video to H.264 with AAC sound, at most 1920 px wide. There is a command for that below, and a free app if you don't use a terminal.

> **Key takeaways**
>
> - The ending `.mp4` says little about what is inside the file.
> - Instagram accepts H.264 or HEVC video with AAC sound.
> - Videos wider than 1920 px, such as 4K, do not fit the rules.
> - If the link opens a web page and not the video, you can get this error too.

## First, check that the link opens a video

Some people with this error had sent a link to a page with a video on it, such as an Instagram post or a preview page. Instagram then gets a web page and can't read it as a video.

Open the link in a private browser window. You should see only the video. If you see a page around it, read [how to fix errors 9004 and 2207052](/blog/instagram-error-9004-2207052) first.

## What Instagram accepts in a Reel

These are the rules in [Meta's documentation](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media):

| Part        | What Instagram accepts                              | What often goes wrong                        |
| ----------- | --------------------------------------------------- | -------------------------------------------- |
| File type   | MP4 or MOV                                          | WebM, AVI or MKV with a new name             |
| Video       | H.264 or HEVC, 4:2:0 color, progressive             | AV1, VP9 or ProRes from an editor or AI tool |
| Sound       | AAC, up to 48 kHz, mono or stereo, 128 kbps         | Opus or 5.1 sound                            |
| Width       | Up to 1920 px                                       | 4K video and screen recordings               |
| Frame rate  | 23 to 60 a second                                   | 15 or 120 a second                           |
| Length      | 3 seconds to 15 minutes                             | Clips under 3 seconds                        |
| Size        | Up to 300 MB, and 25 Mbps                           | Long videos exported at top quality          |
| File layout | Index at the start (`moov` atom), and no edit lists | Files straight from a camera or a cut tool   |

The last row is the one that nobody sees. The video plays everywhere, but Instagram expects the index of the file at the start.

## Check your file

With [ffmpeg](https://ffmpeg.org) installed, this shows what is inside:

```bash
ffprobe -v error \
  -show_entries stream=codec_name,width,height,pix_fmt,r_frame_rate,sample_rate,channels:format=duration,size \
  -of default=noprint_wrappers=1 video.mp4
```

Look for `h264` or `hevc`, `yuv420p`, a `width` of 1920 or less, and `aac`. Here is a file that would break three rules, even though it is an H.264 MP4:

```text
codec_name=h264
width=2560
height=1440
pix_fmt=yuv444p
r_frame_rate=60/1
codec_name=aac
sample_rate=96000
```

It is too wide, it uses 4:4:4 color, and its sound is at 96 kHz.

Without a terminal, open the file in the free app [MediaInfo](https://mediaarea.net/en/MediaInfo).

## Convert it

### With ffmpeg

This command makes a file that fits every rule in the table, as long as the video is between 3 seconds and 15 minutes:

```bash
ffmpeg -i input.mov \
  -vf "scale='min(1920,iw)':-2,format=yuv420p" -r 30 \
  -c:v libx264 -crf 20 -maxrate 20M -bufsize 20M -flags +cgop \
  -c:a aac -b:a 128k -ar 48000 -ac 2 \
  -movflags +faststart -use_editlist 0 \
  output.mp4
```

What the parts do:

- `scale` makes the video narrower if it is over 1920 px, and leaves it alone if not.
- `libx264` and `yuv420p` give the kind of H.264 that plays everywhere.
- `-maxrate` keeps the video under the 25 Mbps limit.
- `+faststart` moves the index to the start, and `-use_editlist 0` leaves out edit lists.

Check the size of the result. If it is over 300 MB, raise `-crf` to 24 or shorten the video.

If only the layout is wrong, you don't have to convert anything. This takes a second and keeps the quality:

```bash
ffmpeg -i input.mp4 -c copy -movflags +faststart -use_editlist 0 output.mp4
```

### With an app

Open the video in [HandBrake](https://handbrake.fr), choose a **Fast 1080p30** preset, and turn on [**Web Optimized**](https://handbrake.fr/docs/en/latest/advanced/web-optimised.html), which moves the index to the start. Leave the format as MP4.

### In Make or n8n

Add a conversion step, such as CloudConvert, before the Instagram step. Choose MP4, H.264 and AAC, and give Instagram the link of the converted file. Several people in [Make's forum](https://community.make.com/t/media-upload-has-failed-with-error-code-2207052-instagram-reels/88655?page=2) solved a related error this way, but not everyone.

## If it still fails

- **Post another video that you know works.** If that one fails too, the problem is the account, the link or Instagram, not the file.
- **Wait and try again.** It is sometimes Meta's fault. In [one thread](https://developers.secure.facebook.com/community/threads/1282097272773932), someone from Meta said that they had fixed a bug behind this error, though some people still saw it later.
- **Look at the code again.** An error 2207053 is an unknown upload error, and Meta says to create a new container and retry.
- **Watch for videos that never finish.** A bad file does not always give an error. We have seen a 3180 px wide screen recording stay on `IN_PROGRESS` for good. Stop waiting after five minutes and check the file.

## How a scheduling tool helps

An API tells you about a bad file when it is time to post. A tool can tell you when you add it.

[Zilfu](/channels/instagram), which we make, checks the file type, size, length and width while you write the post, and says what to change. If Instagram still refuses the video, the post goes to the **Errors** tab and you get an email, so it doesn't fail in silence.

One thing to know first. Zilfu does not convert videos, so a file with AV1 video still needs the steps above. It does check the length, size and width before you schedule: up to 15 minutes, 300 MB and 1920 px wide, the same as Instagram. It costs from $19 a month for 10 accounts, with a 7-day trial that needs no card.

## Sources

Checked on 24 December 2026. We ran the commands on a test file with ffmpeg and looked at the result.

- **Meta.** [Error codes](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/error-codes), [Reel rules](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media) and [content publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/).
- **Forums.** Make threads on [a link to a page instead of a video](https://community.make.com/t/posting-reels-error-code-2207026/25393), [a format that needed converting](https://community.make.com/t/import-instagram-reels-error-2207026/33996) and [an MP4 that fails anyway](https://community.make.com/t/media-upload-has-failed-with-error-code-2207026-while-using-insta-module/56461).
