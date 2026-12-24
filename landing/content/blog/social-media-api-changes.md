---
title: "Social Media API Changes and Deadlines for 2027"
excerpt: "Which API versions stop working and when, and what changed at Meta, Instagram, Threads, X, LinkedIn, YouTube, TikTok and Pinterest. Updated every month."
related:
  - social-media-scheduling-api
  - linkedin-api-403-company-page
  - tiktok-api-posts-private
category: Guide
published_at: 2026-12-24
updated_at: 2026-12-24
read_minutes: 6
author:
  name: Maria
  title: Content Lead
  bio: Maria is the Content Lead at Zilfu, writing about social media scheduling, timing, and strategy.
funnel:
  - landing.features.api
  - landing.features.scheduling
  - landing.features.multiple-accounts
faq:
  - q: When does Graph API v21 stop working?
    a: "On 21 January 2027. Version 22 follows on 20 May 2027, and version 23 on 8 October 2027. A call to a version that has ended is answered by the oldest version that still works, so it may not fail, but it can behave differently."
  - q: What is the latest Graph API version?
    a: "Version 27, released on 4 November 2026. It covers Facebook and Instagram. The Threads API has its own version, 1.0."
  - q: How long does LinkedIn support an API version?
    a: "At least one year. LinkedIn releases new versions through the year, named after the month, such as 202611. After the end date, calls with that version return an error."
  - q: How much does the X API cost now?
    a: "You pay for each request. On 24 December 2026, creating a post costs $0.015, or $0.20 when it has a link. Reading a post costs $0.005 and reading a user $0.010."
  - q: Do these changes affect me if I use a scheduler?
    a: "Mostly not. The scheduler updates its own connection to each network. If you host the scheduler yourself, install its updates before the dates on this page."
---

If your app posts to LinkedIn, the next date to know is 15 January 2027, when API version 202601 stops working. Six days later, Meta ends version 21 of the Graph API. This page lists the deadlines first, then what changed at each network.

We make Zilfu, a scheduler that connects to these APIs, so we follow these changes for our own work. We check every network's changelog and update this page each month. The last check was on 24 December 2026.

> **Key takeaways**
>
> - LinkedIn ends a version almost every month. Move to 202611 to be safe until November 2027.
> - Graph API v21 ends on 21 January 2027, and v22 on 20 May 2027.
> - X removes its old livestream addresses on 1 January 2027.
> - YouTube no longer keeps uploads from unverified apps private.

## Deadlines

| Date        | Network             | What ends                                   | What to do                           |
| ----------- | ------------------- | ------------------------------------------- | ------------------------------------ |
| 1 Jan 2027  | X                   | Livestream routes under `/2/users/:user_id` | Use `/2/sources` and `/2/broadcasts` |
| 15 Jan 2027 | LinkedIn            | Version 202601                              | Change the `Linkedin-Version` header |
| 21 Jan 2027 | Facebook, Instagram | Graph API v21                               | Move to v25 or later                 |
| 15 Feb 2027 | LinkedIn            | Version 202602                              | Change the `Linkedin-Version` header |
| 16 Mar 2027 | LinkedIn            | Version 202603                              | Change the `Linkedin-Version` header |
| 15 Apr 2027 | LinkedIn            | Version 202604                              | Change the `Linkedin-Version` header |
| 20 May 2027 | Facebook, Instagram | Graph API v22                               | Move to v25 or later                 |
| 8 Oct 2027  | Facebook, Instagram | Graph API v23                               | Move to v25 or later                 |
| 16 Nov 2027 | LinkedIn            | Version 202611, the latest today            | Nothing yet                          |

LinkedIn's versions 202605 to 202610 end between May and October 2027, one each month. The full list is on [LinkedIn's migration page](https://learn.microsoft.com/en-us/linkedin/marketing/integrations/migrations).

The two networks treat an old version differently:

- **Meta** answers with [the oldest version that still works](https://developers.facebook.com/docs/graph-api/guides/versioning). Your call may keep working, but a field can disappear without an error.
- **LinkedIn** [returns an error](https://learn.microsoft.com/en-us/linkedin/marketing/versioning), so posting stops that day. In n8n and similar tools it shows up as [`NONEXISTENT_VERSION`](https://community.n8n.io/t/linkedin-node-fails-with-nonexistent-version-20250401-in-n8n-cloud-2-15-x/288332).

## Facebook and the Graph API

- **4 November 2026: version 27.** [Most of the changes](https://ppc.land/metas-api-v27-may-add-catalog-products-to-new-ads-by-default/) are about ads. For pages, you can now add or remove the AI label when you edit a post, with `is_ai_generated`.
- **4 November 2026: old features closed to new apps.** Six older ways of calling the API no longer work for new apps. Existing apps keep them until version 28.
- **27 October 2026: clean-up in all versions.** According to [Social9](https://social9.com/news/meta-graph-api-v26-changes-all-versions-october-27-2026), `date_format` and calls such as `/?ids=` at the root now return an error, and `ETag` caching is gone.
- **June 2026: page statistics.** By 15 June, Meta removed [several Page Insights metrics](https://developers.facebook.com/documentation/pages-api/platforminsights/page) from all versions. Asking for one returns an "invalid metric" error.

## Instagram

All of these are in [Meta's Instagram changelog](https://developers.facebook.com/documentation/instagram-platform/changelog/).

- **28 September 2026: polls and comment prompts.** You can add one of them to a feed post or a Reel. It needs the login through Facebook.
- **28 September 2026: a new warning after publishing.** A post can go live without its caption or its tags. The answer now says so in `config_issue`, so check that field and not only the status.
- **28 September 2026: clearer errors.** You now get a specific error for a caption that is too long, too many hashtags, and accounts that can't publish videos.
- **30 July 2026: `media_url` can be missing.** It is left out for videos with licensed audio, and for Reels with downloads turned off. Don't count on it being there.
- **22 June 2026: AI label.** Set `is_ai_generated` when you create the post. Stories also got a `link_clicks` metric.
- **1 June 2026: music for Reels.** Apps can search original sounds and royalty-free music, and add them to a Reel.

If your posts fail with a number and no reason, see our guides to [error 2207026](/blog/instagram-error-2207026) and [errors 9004 and 2207052](/blog/instagram-error-9004-2207052).

## Threads

- **12 November 2026: trending topics.** The Trending Topics API is open to all developers, Meta said on its [Threads changelog account](https://www.threads.com/@threadsapi.changelog).
- **August 2026: small changes to tokens.** You can check a token without a test user, and the first token you get now includes its `token_type`.
- **March 2026: GIFs and embeds.** GIFs now come from GIPHY, because Tenor stopped on 31 March. Embedding a post no longer needs a token.

The older entries are in the [Threads changelog](https://developers.facebook.com/documentation/threads/changelog).

## X

X charges for each request, so a change in price matters as much as a change in the API. The entries below are from [X's changelog](https://docs.x.com/changelog).

- **2 December 2026: better errors.** An error now names the permission that is missing, or gives the page where you add credits. The console also shows how long your credits will last.
- **1 December 2026: when to try again.** A 429 error now has a `retry-after` header with the seconds to wait.
- **5 November 2026: new livestream routes.** The old ones are removed on 1 January 2027.
- **2 October 2026: free credits.** You get $20 when you save a card, and up to $50 to match your first automatic top-up.
- **21 September 2026: move from OAuth 1.0a to 2.0.** You can exchange the old tokens, and people don't have to sign in again.
- **1 September 2026: video limits.** They depend on the account that posts: 20 minutes and 8 GB normally, 125 minutes and 16 GB with Premium.

**Check your bill for expansions.** X told developers in October that it would [charge for the extra objects in an answer](https://devcommunity.x.com/t/inform-x-api-ppu-expansions-update/279110) from 22 November, such as the author of each post. [Sorsa](https://api.sorsa.io/blog/twitter-api-pricing-2026) reports that this has started. X's [price list](https://docs.x.com/x-api/getting-started/pricing) did not mention it on 24 December, so compare your own usage before and after that date.

## LinkedIn

- **November 2026: version 202611.** This is the latest one, and it works until 16 November 2027.
- **October and November 2026: two versions ended.** 202510 stopped on 15 October and 202511 on 16 November.

A tool or a script that worked for a year and then stopped in the middle of a month probably has an old version in its header. If you get a 403 instead, the cause is a permission, and [this guide](/blog/linkedin-api-403-company-page) helps.

## YouTube

All of these are in [Google's revision history](https://developers.google.com/youtube/data/revision_history).

- **16 November 2026: views on TV.** When several people watch together on a TV, public view counts now include them. Earnings don't change.
- **3 November 2026: thumbnails for Shorts.** You can upload your own once the video is processed.
- **2 November 2026: uploads from unverified apps are no longer private.** Without a privacy status, a video is now public by default. Set `privacyStatus` yourself if your script relied on the old rule.
- **14 September 2026: larger thumbnails.** The limit went from 2 MB to 50 MB.
- **27 August 2026: views count from the first moment.** This is now the same for long videos, live videos and Shorts, so don't compare views from before and after that date.
- **1 June 2026: separate quotas.** Uploads and searches each have their own quota.

## TikTok

We found no change to the Content Posting API in 2026 in [TikTok's changelog](https://developers.tiktok.com/doc/changelog). The main rule is still the same: until TikTok has audited your app, [every post stays private](/blog/tiktok-api-posts-private).

## Pinterest

The changes since June are mostly for ads. Two others in [Pinterest's changelog](https://developers.pinterest.com/docs/changelog/) matter if you publish pins:

- **September 2026:** a new error when an app may not see a person's data.
- **August 2026:** new developer terms and guidelines.

New apps still start with [trial access](/blog/pinterest-api-trial-access), where only you can see your pins.

## How to be ready for the next change

1. **Keep each version in one setting.** Then a new version is one edit and not a search through your code.
2. **Put the end dates in your calendar,** two weeks early.
3. **Read the whole answer after you publish.** Networks add warnings to answers that look successful.
4. **Send a test post after each update,** to an account that nobody follows.

Or let a scheduler do it. With [Zilfu](/features/api), you call one API and we keep the connections to the networks up to date. It costs from $19 a month for 10 accounts, with a 7-day trial that needs no card. If you host Zilfu yourself, install the updates.

## Sources

Checked on 24 December 2026. For Threads and Meta's list of versions, we could only open copies from 27 October 2026.

- **Meta.** [Graph API versions](https://developers.facebook.com/docs/graph-api/changelog/versions), [how versions end](https://developers.facebook.com/docs/graph-api/guides/versioning), [Instagram changelog](https://developers.facebook.com/documentation/instagram-platform/changelog/) and [Threads changelog](https://developers.facebook.com/documentation/threads/changelog).
- **LinkedIn.** [Versions and end dates](https://learn.microsoft.com/en-us/linkedin/marketing/integrations/migrations).
- **X.** [Changelog](https://docs.x.com/changelog) and [prices](https://docs.x.com/x-api/getting-started/pricing).
- **Others.** [YouTube](https://developers.google.com/youtube/data/revision_history), [TikTok](https://developers.tiktok.com/doc/changelog) and [Pinterest](https://developers.pinterest.com/docs/changelog/).
- **Reports.** [PPC Land on version 27](https://ppc.land/metas-api-v27-may-add-catalog-products-to-new-ads-by-default/), [Social9 on 27 October](https://social9.com/news/meta-graph-api-v26-changes-all-versions-october-27-2026) and [Sorsa on X's prices](https://api.sorsa.io/blog/twitter-api-pricing-2026).
