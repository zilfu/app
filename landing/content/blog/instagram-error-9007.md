---
title: 'Instagram Error 9007: "Media ID Is Not Available"'
excerpt: "Error 9007 means that Instagram was still working on your photo or video when your tool tried to publish it. See what to change in Make, n8n, Zapier or your code."
related:
  - instagram-error-9004-2207052
  - instagram-api-request-limit-reached
  - instagram-carousel-google-sheets-make-n8n
category: Guide
published_at: 2026-12-26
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
  - q: What does "Media ID is not available" mean?
    a: "Your tool asked Instagram to publish a photo or video that Instagram had not finished preparing. It is error 9007, with the detailed code 2207027. Meta's advice is to check the status and publish when it says `FINISHED`."
  - q: Is error 9007 a problem with my file?
    a: "Usually not. If the file were the problem, Instagram would normally give another error, such as 9004 or 2207026. Many people see 9007 come and go with the same file."
  - q: Does converting PNG to JPEG fix error 9007?
    a: "Convert it anyway, because Instagram's API only accepts JPEG images. But don't expect it to fix this error for good. People in Make's forum report 9007 with JPEG files too."
  - q: Does signing in to Instagram again fix error 9007?
    a: "It helped some people for a few days, and did nothing for others. An expired sign-in normally gives a different error."
  - q: How long should I wait before I publish?
    a: "Don't use a fixed time if you can check the status. Meta suggests that you check once a minute, for up to 5 minutes. Images are often ready in seconds, and videos take longer."
  - q: Can retrying create the same post twice?
    a: "Yes, it can. One person in Make's forum got duplicate posts after turning on retries. If you retry, look at the account first, or publish the same container again instead of making a new one."
---

Error 9007 means that **your tool tried to publish the post before Instagram had finished preparing the photo or video**. Your file is probably fine, and so is your account.

The fix is to wait until Instagram says that the file is ready. In your own code or in n8n, you can do that properly. Make and Zapier do both steps for you, so there you can only try again, or use another way to publish.

> **Key takeaways**
>
> - Instagram publishes in two steps, and 9007 means that the second one came too early.
> - Ask for the status, and publish when it is `FINISHED`.
> - In Make and Zapier, trying again after a minute is what works most often.
> - New sign-ins and converted images helped some people, but the error often came back.

## What the messages look like

```text
Media ID is not available (9007, OAuthException)
The media is not ready for publishing, please wait for a moment
Could not publish media file. Media ID is not available
```

In Meta's [list of errors](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/error-codes), the detailed code is 2207027.

## Why it happens

Posting to Instagram through the API takes two requests:

1. **Create a container.** You send the link and the text. Instagram answers at once with an ID, and then downloads and prepares the file in the background.
2. **Publish the container.** You send that ID back, and the post goes live.

If the second request arrives before the file is ready, you get 9007. The time Instagram needs changes from one post to the next. That is why the same workflow can run for weeks, fail today, and work again when you press the button.

Since September 2025, this has happened to a lot of people at once. The [thread in Make's forum](https://community.make.com/t/instagram-module-suddenly-failing-with-media-id-is-not-available-9007-oauthexception/92819) has more than 110 replies, and [Zapier's forum](https://community.zapier.com/troubleshooting-99/error-media-id-is-not-available-when-using-instagram-for-business-51655) has one too. Make said that the cause is on Meta's side, and Zapier's team thinks that Instagram had not finished processing the file.

## Fix it in your own code

After you create the container, ask for its status:

```bash
curl "https://graph.instagram.com/v25.0/$CONTAINER_ID?fields=status_code,status&access_token=$TOKEN"
```

| `status_code` | What it means                      | What to do                                          |
| ------------- | ---------------------------------- | --------------------------------------------------- |
| `IN_PROGRESS` | Instagram is still working on it   | Wait, then ask again                                |
| `FINISHED`    | It is ready                        | Publish it now                                      |
| `ERROR`       | Instagram could not use the file   | Read `status` for the reason, and fix the file      |
| `EXPIRED`     | You did not publish it in 24 hours | Create a new container                              |
| `PUBLISHED`   | It is already on Instagram         | Stop. Publishing again could give you a second post |

This script does the whole job for a photo. It checks every 10 seconds, for up to 5 minutes:

```bash
API="https://graph.instagram.com/v25.0"

CONTAINER_ID=$(curl -s "$API/$IG_USER_ID/media" \
  -d "image_url=https://example.com/photo.jpg" \
  --data-urlencode "caption=Hello from the API" \
  -d "access_token=$TOKEN" | jq -r .id)

for i in $(seq 1 30); do
  STATUS=$(curl -s "$API/$CONTAINER_ID?fields=status_code&access_token=$TOKEN" | jq -r .status_code)
  [ "$STATUS" = "IN_PROGRESS" ] || break
  sleep 10
done

if [ "$STATUS" = "FINISHED" ]; then
  curl -s "$API/$IG_USER_ID/media_publish" \
    -d "creation_id=$CONTAINER_ID" -d "access_token=$TOKEN"
else
  echo "Not published. The status is $STATUS"
fi
```

Meta suggests a slower pace, [once a minute for up to 5 minutes](https://developers.facebook.com/docs/instagram-platform/content-publishing/). Use that if you post a lot, because every check counts toward your request limit.

**Carousels need more waiting.** Wait for each photo and video first. Then create the carousel, and wait for that one as well.

If you still get 9007 after `FINISHED`, wait 30 seconds and publish **the same container** again. Don't start over with a new one, or you may end up with two posts.

## Fix it in n8n

Many n8n workflows have a Wait step of a few seconds between the two requests. It works until Instagram is slow. Replace it with a loop:

1. **HTTP Request:** create the container.
2. **Wait:** 30 seconds.
3. **HTTP Request:** ask for `status_code`, as shown above.
4. **Switch:** if it is `FINISHED`, go to the publish request. If it is `IN_PROGRESS`, go back to the Wait step. For anything else, stop and send yourself a message.

Add a counter, or a limit in the Switch, so that the loop ends after about 10 rounds.

## Fix it in Make

Make's Instagram module sends both requests by itself, and you can't put a pause between them. This is what people in the [forum thread](https://community.make.com/t/instagram-module-suddenly-failing-with-media-id-is-not-available-9007-oauthexception/92819) tried:

| What they tried                                     | What happened                                                              |
| --------------------------------------------------- | -------------------------------------------------------------------------- |
| Trying again automatically, with a Break handler    | Works most of the time. One person counted about 90% with 5 tries          |
| Posting the photo to Facebook first                 | Two people say it works. The photo also appears on your Facebook Page      |
| Connecting Facebook or Instagram again              | Worked for some, often only for a few days                                 |
| Converting the image to JPEG, or using CloudConvert | Mixed. It worked for some and then stopped                                 |
| A pause before the Instagram module                 | Did not help, because the module still sends both requests without a pause |

In December 2025, Make said that it had found a way around the problem. Some people confirmed it, and others still had the error two weeks later.

**To set up the retry:**

1. Right-click the Instagram module and choose **Add error handler**, then **Break**.
2. Turn on automatic completion, with 5 attempts and 1 minute between them.
3. In the scenario settings, allow **storing incomplete executions**. Without it, Break can't try again.

Look at your account after the first few runs. One person got the same post more than once with this setup.

## Fix it in Zapier

Zapier's Instagram action also does both steps. Its team suggests [replaying the failed run](https://community.zapier.com/troubleshooting-99/error-media-id-is-not-available-when-using-instagram-for-business-51655), or turning on Autoreplay, which needs a paid plan. A Delay step before the Instagram action did not help everyone, for the same reason as in Make.

## Or let another tool publish it

If the error keeps coming back, stop using the built-in Instagram step, and send the post to a tool that waits for you.

[Zilfu](/channels/instagram), which we make, does the waiting described on this page. It checks each photo and video until Instagram says `FINISHED`, does the same for the carousel, and only then publishes. If Instagram still answers that it isn't ready, Zilfu tries again a little later, and you get an email if the post fails in the end.

You can keep your workflow and only change the last step. We have ready recipes for [Make](/blog/make-post-google-drive-to-instagram), for [n8n](/blog/n8n-post-to-instagram-linkedin-tiktok), and for [carousels from a Google Sheet](/blog/instagram-carousel-google-sheets-make-n8n). The API is on every plan, from $19 a month, with a 7-day trial that needs no card.

## If the error is a different one

| Error                 | What it means                               | Where to go                                                               |
| --------------------- | ------------------------------------------- | ------------------------------------------------------------------------- |
| 9004 or 2207052       | Instagram could not download the file       | [Fix errors 9004 and 2207052](/blog/instagram-error-9004-2207052)         |
| 2207026               | The video format is not supported           | [Fix error 2207026](/blog/instagram-error-2207026)                        |
| Request limit reached | Too many requests, or Instagram blocked you | [Find out which limit you hit](/blog/instagram-api-request-limit-reached) |
| 2207006               | The container was not found                 | Check that the same account and token made it, then create a new one      |
| 2207008               | The container does not exist or has expired | Try again once or twice within 2 minutes, then create a new one           |

## Sources

Checked on 26 December 2026.

- **Meta.** [Error codes](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/error-codes) and [content publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/).
- **Make.** The [forum thread on 9007](https://community.make.com/t/instagram-module-suddenly-failing-with-media-id-is-not-available-9007-oauthexception/92819) and the [list of Instagram modules](https://apps.make.com/instagram-business).
- **Zapier.** The [forum thread on the same error](https://community.zapier.com/troubleshooting-99/error-media-id-is-not-available-when-using-instagram-for-business-51655).
