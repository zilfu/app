---
title: "TikTok API: Why Your Posts Stay Private"
excerpt: "Until TikTok audits your app, every post is private and the account has to be private too. See what the audit checks, who can pass, and what to do if you can't."
related:
  - can-you-schedule-tiktok-posts
  - how-to-schedule-social-media-posts-with-an-api
  - social-media-scheduling-api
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
  - q: Why are my TikTok API posts private?
    a: "TikTok has not audited your app. Until it does, the app can only create posts that are visible to the account owner. Changing `privacy_level` in your request does not help."
  - q: What does unaudited_client_can_only_post_to_private_accounts mean?
    a: "Your app has not passed TikTok's audit, and the TikTok account you post to is public. Set the account to private for testing, or ask TikTok for the audit."
  - q: Can I make a private TikTok post public later?
    a: "Yes, by hand. The owner sets the account to public in the TikTok app, and then changes who can see each post to Everyone. The API can't do it for you."
  - q: Is app review the same as the audit?
    a: "No. App review gives your app access to the Content Posting API and its permissions. The audit comes after it and lifts the private limit. You need both to publish for everyone."
  - q: Can I pass the audit with an app for my own account?
    a: "Probably not. TikTok lists tools that only post to accounts of the developer or their team as not acceptable."
  - q: How long does the TikTok audit take?
    a: "TikTok says that app review takes from several days to two weeks. It gives no time for the audit. Another scheduling company, bundle.social, describes it as weeks, and variable."
---

Your TikTok posts stay private because **TikTok has not audited your app**. Until it does, everything you publish through the Content Posting API is visible only to the owner of the account. This is a rule for the app, not a fault in your code or your TikTok account.

There are three ways out: pass the audit, send the video to TikTok and publish it by hand, or post through a tool that has already passed. The audit is made for products with many users, so it is the wrong route if you just want to post to your own account.

> **Key takeaways**
>
> - An app that has not been audited can only post with the privacy level `SELF_ONLY`.
> - The TikTok account must be private too, or you get an error.
> - App review and the audit are two separate steps.
> - TikTok does not accept tools that are only for your own accounts.

## What the errors mean

| Error                                                | What it means                                                     | What to do                                                                     |
| ---------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `unaudited_client_can_only_post_to_private_accounts` | Your app is not audited and the account is public                 | Make the account private to test, or pass the audit                            |
| `privacy_level_option_mismatch`                      | You sent a privacy level that this account can't use              | Ask for the options first, and send one of them                                |
| `scope_not_authorized`                               | The person did not allow `video.publish`                          | Ask them to sign in again and allow it                                         |
| `reached_active_user_cap`                            | Too many different people posted through your app today           | Wait until tomorrow                                                            |
| `spam_risk_too_many_posts`                           | This account has reached its daily limit for posts from the API   | Wait. The limit is usually about 15 posts a day                                |
| `url_ownership_unverified`                           | You sent a link to a video on a domain that you have not verified | [Verify the domain, or upload the file](/blog/tiktok-url-ownership-unverified) |

All of them are in [TikTok's reference](https://developers.tiktok.com/doc/content-posting-api-reference-direct-post).

## The limits before the audit

- Posts are only visible to the account owner.
- Every account you post to must be set to private at that moment.
- At most 5 people can post through your app in 24 hours.

This is enough to build and test, and not for real use.

**To make a test post public,** the owner has to do it in the TikTok app: first set the account to public, then open the post and change who can see it to **Everyone**. You have to do this for every post.

## How to pass the audit

### 1. Get through app review

Register your app in [TikTok for Developers](https://developers.tiktok.com), add the Content Posting API, turn on Direct Post, and ask for the `video.publish` permission. [TikTok wants](https://developers.tiktok.com/docs/en/app-review-guidelines) a real website, not just a sign-in page, with a privacy policy and terms that are easy to find. You also send a video of the whole flow, recorded in TikTok's sandbox.

### 2. Build the screen that TikTok asks for

This is what the audit is really about. [TikTok's guidelines](https://developers.tiktok.com/doc/content-sharing-guidelines) say what people must see before they post:

- The name of the TikTok account they are posting to
- A preview of the video, and a title that they can edit
- A choice of who can see the post, **with nothing selected at first**. The options come from TikTok, through the creator info request
- Switches for comments, duets and stitches, **all off at first**. Gray out the ones that the account has turned off
- A way to say that the post is an ad. Paid partnerships can't be private
- A sentence that says they agree to TikTok's Music Usage Confirmation, before the button
- A note that the post can take a few minutes to appear

Also check the length of the video against the limit for that account, and don't add your logo or a watermark.

### 3. Ask for the audit

Apply from the developer portal and say how many people you expect to post each day. TikTok sets your daily limit from that number. Send a video that shows the sign-in, the TikTok permission window, the screen above, and the post appearing on TikTok.

### Why apps are refused

- The app is only for accounts that you or your team manage.
- It copies content from other platforms to TikTok.
- The video does not show the whole flow, or something is already selected on the screen.
- The website, the terms or the privacy policy is missing.

## If you can't pass the audit

### Send the video to TikTok and finish it there

The Content Posting API has a second way, [uploading as a draft](https://developers.tiktok.com/doc/content-posting-api-get-started-upload-content/). It uses the `video.upload` permission. The person gets a notification in TikTok, opens the video, writes the text and publishes it themselves. TikTok allows 5 unfinished drafts per person in 24 hours.

It is a good choice if you want to add a TikTok sound anyway. It is not automatic, because someone has to pick up the phone for every post.

### Post through a tool that has passed

Scheduling tools have been through this with their own app. You sign in to TikTok and choose who can see the post.

[Zilfu](/channels/tiktok), which we make, publishes videos and photo posts for everyone, on public accounts, at the time you choose. You can use it in two ways:

- **In the app:** posts are public unless you change it. Comments are off until you turn them on, because TikTok requires that.
- **With the API or an AI assistant:** ask for `PUBLIC_TO_EVERYONE` in the request. If you leave the privacy level out, Zilfu keeps the post private, so that a test never goes public by mistake. The [API quickstart](/docs/api-quickstart) has the first steps.

It costs from $19 a month for 10 accounts, with a 7-day trial that needs no card. Videos can be up to 10 minutes long, or less if TikTok sets a lower limit for your account. TikTok's daily limits apply to approved tools too, so a post can fail on a very busy day. You then get an email with the reason.

If you host Zilfu on your own server, you use your own TikTok app, and the audit is yours to pass.

## Sources

Checked on 24 December 2026.

- **TikTok.** [Content sharing guidelines](https://developers.tiktok.com/doc/content-sharing-guidelines), [Direct Post reference](https://developers.tiktok.com/doc/content-posting-api-reference-direct-post), [how to get started](https://developers.tiktok.com/docs/en/content-posting-api-get-started), [app review guidelines](https://developers.tiktok.com/docs/en/app-review-guidelines) and [questions about review](https://developers.tiktok.com/docs/en/getting-started-faq).
- **Other companies.** [bundle.social on the approval](https://bundle.social/blog/tiktok-api-approval) and [Zernio on the audit](https://zernio.com/tiktok/content-audit).
