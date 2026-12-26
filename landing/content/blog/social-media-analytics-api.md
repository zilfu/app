---
title: "Social Media Analytics API: 7 Compared on Price and Data"
excerpt: "Seven social media analytics APIs compared: what they cost, how often the numbers update, how far back they go, and which one fits your own accounts or your app."
related:
  - social-media-scheduling-api
  - best-ayrshare-alternatives
  - instagram-api-access
category: Guide
published_at: 2026-08-08
updated_at: 2026-12-26
read_minutes: 8
author:
  name: Maria
  title: Content Lead
  bio: Maria is the Content Lead at Zilfu, writing about social media scheduling, timing, and strategy.
funnel:
  - landing.features.analytics
  - landing.features.api
  - landing.agents
faq:
  - q: What is a social media analytics API?
    a: "It is a way for your code to read the numbers of social media posts and accounts, such as views, likes, comments and followers. You can use the API of each network, or one API that reads several networks for you."
  - q: Is there a free social media analytics API?
    a: "Zernio gives you two accounts for free, with analytics. Upload-Post has a free plan with two profiles, without TikTok. The APIs of Meta, LinkedIn, TikTok and Pinterest cost nothing, but you have to build an app and often pass a review. X charges for every post that you read."
  - q: Can I get the analytics of accounts that are not mine?
    a: "Not with these APIs. The owner of the account has to connect it first. For public data about other accounts, such as competitors, you need a different kind of tool."
  - q: How far back can I read?
    a: "It depends on the network. Instagram keeps account numbers for up to 90 days, LinkedIn gives the last 12 months for company pages, and Facebook the last two years. X gives detailed numbers only for posts from the last 30 days. To keep more, store the numbers yourself."
  - q: Can I get Instagram analytics for a small account?
    a: "Only partly. Meta says that some metrics are not available on Instagram accounts with fewer than 100 followers. No tool can change that."
  - q: Which networks tell you how many people saw a post?
    a: "Instagram, Facebook and LinkedIn do. X, Threads, TikTok and Pinterest only count views, so one person who looks twice counts twice."
  - q: How often do the numbers update?
    a: "It depends on the tool. Zilfu collects them every 4 hours, and bundle.social every 24 hours unless you ask for more. The networks are slow too. Meta updates most Facebook Page numbers once a day."
  - q: Can one API give the same metrics for every network?
    a: "No, because the networks don't count the same things. Pinterest counts saves, and Threads counts quotes. Be careful with one engagement rate for all networks, because it mixes numbers that mean different things."
---

A social media analytics API lets your code read the views, likes, comments and followers of social media accounts. **Which one you need depends on whose accounts you want to read:**

- **Your own accounts, or your clients':** any of the seven below can do it. The cheapest start at $10 to $19 a month, and Zilfu also gives your team a calendar and reports to open in the browser.
- **The accounts of your app's users:** Post For Me, Zernio, bundle.social, Upload-Post, or Ayrshare. Your users connect their accounts to your app. Zilfu can't do this.
- **Accounts that nobody connects, such as competitors:** none of these. They only read accounts whose owner has said yes.

We make Zilfu, one of the seven. We took the facts about the others from their own pages in December 2026, and we have not tested them ourselves.

> **Key takeaways**
>
> - For ten accounts, prices go from $10 to $299 a month.
> - Check how often the numbers update, and what the API sends when a number is missing.
> - Only Instagram, Facebook and LinkedIn tell you how many people saw a post.
> - No API can give you history that the network has already deleted.

## The seven APIs compared

| API                                                            | Price with analytics                                         | Networks                                | How fresh the numbers are                                   |
| -------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------- | ----------------------------------------------------------- |
| [Zilfu](/features/analytics)                                   | From $19 a month for 10 accounts                             | 7                                       | Every 4 hours, for posts of the last 90 days                |
| [Post For Me](https://www.postforme.dev/pricing)               | From $10 a month for 1,000 posts                             | 9 for posting, not listed for analytics | Not stated                                                  |
| [Outstand](https://www.outstand.so/social-media-analytics-api) | From $19 a month, any number of accounts                     | 12                                      | Not stated                                                  |
| [Upload-Post](https://www.upload-post.com/pricing/)            | Free for 2 profiles, then from $24 a month for 5             | 11                                      | Read from the network when you ask                          |
| [Zernio](https://zernio.com/pricing)                           | 2 accounts free, then up to $6 a month for each              | 10                                      | Every hour for 30 days, then every week                     |
| [bundle.social](https://bundle.social/pricing)                 | $100 a month                                                 | 13                                      | Every 24 hours, or up to every hour                         |
| [Ayrshare](https://www.ayrshare.com/pricing/)                  | $149 a month for 1 profile, $299 for 10 with all the numbers | 12                                      | Changes with the network. Each answer says when to ask next |

A profile is one brand or one person, with one account on each network.

**With ten accounts,** you would pay $10 a month with Post For Me, $19 with Zilfu or Outstand, and $48 with Zernio. bundle.social costs $100. With Upload-Post and Ayrshare it depends on how many brands the ten accounts belong to.

## What to check before you choose

**What happens when a number is missing?** This one is easy to overlook. If a network doesn't send a number, some APIs return `0`, and your report then says that nobody saw the post. bundle.social returns `0`. Zilfu and Outstand return `null`, with the reason.

**How often do the numbers update?** If you want to react while a post is still new, once every 24 hours is too slow.

**How long are the numbers kept?** bundle.social keeps its daily copies for 30 days. Zernio lets you read up to 366 days in one request, and Ayrshare about four quarters on most networks. If you want to compare this year with last year, save the numbers in your own database from the first day.

**Is X included?** X charges for reading posts. Zernio adds that cost to your bill, and Outstand asks you to use your own X app.

**Can your users connect their accounts inside your app?** With Zilfu they can't, because accounts are connected in the browser, in Zilfu.

## Or use the networks' own APIs

They are free, except X. The work is in the setup: you need an app for each network, a review by most of them, and code to renew the sign-ins.

| Network                                                                                                                            | How many people saw it   | How many times it was seen | How far back                              |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------- | ----------------------------------------- |
| [Instagram](https://developers.facebook.com/docs/instagram-platform/insights/)                                                     | `reach`                  | `views`                    | 90 days for the account's numbers         |
| [Facebook Pages](https://developers.facebook.com/docs/graph-api/reference/v23.0/insights)                                          | Yes, for each post       | Changed in June 2026       | 2 years, 90 days in each request          |
| [LinkedIn company pages](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/organizations/share-statistics) | `uniqueImpressionsCount` | `impressionCount`          | 12 months                                 |
| [Threads](https://developers.facebook.com/docs/threads/insights)                                                                   | No                       | `views`                    | Since 1 June 2024                         |
| [X](https://docs.x.com/x-api/fundamentals/metrics)                                                                                 | No                       | `impression_count`         | 30 days for clicks and other private data |
| [TikTok](https://developers.tiktok.com/doc/display-api-get-started)                                                                | No                       | `view_count`               | Not stated                                |
| [Pinterest](https://developers.pinterest.com/docs/api/v5/)                                                                         | No                       | `IMPRESSION`               | Not stated                                |

Some limits stay, whichever tool you use:

- **Small accounts get less.** Instagram leaves out some numbers below 100 followers, and Facebook Pages need at least 100 likes.
- **X costs money.** Reading a post costs [$0.005](https://docs.x.com/x-api/getting-started/pricing), or $0.001 if it is your own.
- **Metrics disappear.** Meta removed some Facebook Page metrics in June 2026, in every version of its API at once. We keep a list of [changes to social media APIs](/blog/social-media-api-changes).

If you only need Instagram, start with [how to get access to the Instagram API](/blog/instagram-api-access).

## People and views are not the same

Three networks count people: Instagram, Facebook and LinkedIn. The other four only count views. If one person looks at your post three times, that is one person and three views.

![Two-column grid showing Instagram, Facebook and LinkedIn report a people-counting metric while X, Threads, TikTok and Pinterest report appearances only](/images/articles/analytics-who-counts-people.svg)

This matters when a tool shows one engagement rate for all networks. A rate per person is always equal to or higher than a rate per view, so the two should not be compared, or averaged. LinkedIn has both numbers, and its own `engagement` field uses views.

We made this mistake ourselves. An early version of Zilfu had one "reach" column, which showed views on some networks. We removed it, and now each network keeps its own numbers, with an explanation next to each one.

## An example request

This asks Zilfu for the numbers of one account in November:

```bash
curl "https://app.zilfu.app/api/spaces/42/accounts/310/analytics?from=2026-11-01&to=2026-11-30" \
  -H "Authorization: Bearer $ZILFU_TOKEN" -H "Accept: application/json"
```

The answer has the totals, the change from the 30 days before, the followers, and one entry for each day. Add `/posts` before the `?` to get a list of posts, each with its own numbers. This is one number from that list, on a network that didn't send it:

```json
{ "value": null, "status": "unavailable", "reason": "permission_missing" }
```

You can also ask in plain words. Connect Claude or ChatGPT to the [MCP server](/docs/mcp-analytics) and ask "Which posts did best last month?". The [API recipes](/docs/api-recipes#read-analytics) have more examples.

## When Zilfu is the right choice, and when it isn't

**It fits** if you want the numbers of your own accounts or your clients', in the same place where you schedule the posts. Analytics is on [every plan](/pricing), from $19 a month for 10 accounts, with a 7-day trial that needs no card. You get a page to look at, a CSV file, the API and the MCP server.

**Choose something else** if:

- **Your app's users have to connect their own accounts.** Look at Post For Me, Zernio, bundle.social or Ayrshare.
- **You need Bluesky, Reddit or a new YouTube channel.** Zilfu reads Facebook, Instagram, LinkedIn, Pinterest, Threads, TikTok and X.
- **You need numbers for posts older than 90 days.** Zilfu keeps what it has collected, but stops updating a post after 90 days.

To compare the same kind of tools for publishing, read our [social media scheduling API comparison](/blog/social-media-scheduling-api) or the [Ayrshare alternatives](/blog/best-ayrshare-alternatives).

## Sources

Checked on 26 December 2026.

- **The tools.** Pricing and analytics pages of [Upload-Post](https://www.upload-post.com/social-media-analytics-api/), [Zernio](https://zernio.com/social-media-analytics) and its [documentation](https://docs.zernio.com/multi-tenant/analytics), [Post For Me](https://www.postforme.dev/pricing), [Outstand](https://www.outstand.so/social-media-analytics-api), [bundle.social](https://bundle.social/social-media-analytics-api), and [Ayrshare](https://www.ayrshare.com/social-media-analytics-api/) and its [documentation](https://www.ayrshare.com/docs/apis/analytics/overview).
- **The networks.** The documentation linked in the table of networks, and [X's prices](https://docs.x.com/x-api/getting-started/pricing).
