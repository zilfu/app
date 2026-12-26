---
title: 'Instagram API "Request Limit Reached": Which Limit Is It?'
excerpt: "The same message can mean too many requests, too many posts, or a block for spam. Use two requests to find out which one you have, how long it lasts and what to do."
related:
  - instagram-error-9007
  - instagram-error-9004-2207052
  - social-media-api-changes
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
  - q: What does "Application request limit reached" mean on Instagram?
    a: "It is error 4. Either your app sent too many requests, or Instagram thinks that your posts look like spam. If the detailed code is 2207051, it is the second one, and it has nothing to do with the number of requests."
  - q: How many posts can I publish through the Instagram API in a day?
    a: "Meta's documentation says 100 in one place and 50 in two others, for any period of 24 hours. A carousel counts as one post. Ask the API for your own number with `content_publishing_limit`."
  - q: How long does the Instagram request limit last?
    a: "The limit for an app is counted over one hour, so it clears by itself. The limit on posts is counted over the last 24 hours. Meta gives no time for a spam block, and some people waited for days."
  - q: What is Instagram error 2207051?
    a: 'It means that Instagram blocked the action to protect its community. Meta''s message is "We restrict certain activity to protect our community. Tell us if you think we made a mistake". It often follows many posts in a short time.'
  - q: Why does Instagram say the post failed when it is on my profile?
    a: "With error 2207051, several developers report that the post goes live anyway. Always look at the account before you send the post again, or you will publish it twice."
  - q: Can a scheduling tool get around Instagram's limits?
    a: "No. The limits belong to your Instagram account, or to the app that posts for you. A tool can spread your posts out and avoid needless requests, but it can't raise Meta's numbers."
---

"Application request limit reached" sounds like you sent too many requests. Often you did not. **Instagram uses almost the same message for three different problems**: too many requests, too many posts, and a block because your activity looks like spam.

The detailed code, called `error_subcode`, tells you which one it is. If your tool doesn't show it, two small requests will.

> **Key takeaways**
>
> - Look for the `error_subcode` first. 2207051 is a block, not a limit.
> - With 2207051, the post may be live even though you got an error. Check before you try again.
> - Limits clear by themselves, after an hour or a day. A block can last longer.
> - Trying again and again makes all of them worse.

## Which error do you have?

| Code  | Detailed code | What it means                                               | What to do                                          |
| ----- | ------------- | ----------------------------------------------------------- | --------------------------------------------------- |
| 4     | None          | Your app sent too many requests in the last hour            | Stop for an hour, then send fewer                   |
| 4     | **2207051**   | Instagram blocked the action because it looks like spam     | Stop posting, and check if the post is live         |
| 9     | 2207042       | The account has reached its daily number of posts           | Wait until older posts are more than 24 hours old   |
| 17    | None          | The person whose sign-in you use has sent too many requests | Stop for an hour, then send fewer                   |
| 25    | 2207050       | The Instagram account is restricted or inactive             | Open the Instagram app and do what it asks          |
| 80002 | None          | Your app has sent too many requests for this account        | Read the waiting time in the answer, as shown below |

In Make, the text can be "User is performing too many actions (9, OAuthException)" or "Application request limit reached (4, OAuthException)". Open the details of the failed step to look for the detailed code.

## Check with two requests

**1. How many posts have you used?**

```bash
curl "https://graph.instagram.com/v25.0/$IG_USER_ID/content_publishing_limit?fields=quota_usage,config&access_token=$TOKEN"
```

```json
{
  "data": [
    {
      "quota_usage": 2,
      "config": { "quota_total": 50, "quota_duration": 86400 }
    }
  ]
}
```

This account has used 2 of 50 posts in the last 24 hours. If your two numbers are far apart, the daily limit is not your problem.

**2. How many requests have you used?** Meta puts this in the headers of every answer. Add `-i` to see them:

```bash
curl -si "https://graph.instagram.com/v25.0/me?fields=id&access_token=$TOKEN" | grep -i usage
```

You may see `x-app-usage`, for your whole app, or `x-business-use-case-usage`, for one account. The numbers are percentages. At 100, Meta refuses your requests. The second header also has `estimated_time_to_regain_access`, the number of minutes to wait.

**If both are low and you still get error 4, it is most likely a block.** One developer [had exactly this](https://dev.to/justjinoit/instagram-graph-api-lies-to-you-3-things-that-broke-my-automation-12n2): no posts counted, 0% of the requests used, and "request limit reached" with the code 2207051. They had published 13 posts in one hour while testing. Waiting did not help them. The errors stopped after they added a permission that was missing and made a new token.

## If you sent too many requests

Stop completely for an hour. Meta warns that requests you send while you are over the limit [still count](https://developers.facebook.com/docs/graph-api/overview/rate-limiting/), so retrying makes you wait longer.

Then look for the step that sends the most. These are the usual ones:

- A workflow that looks for new comments or posts every minute
- A loop that checks if a video is ready, every second
- An error handler that tries again without a pause
- Reading the numbers of every old post each time, instead of only recent ones

For each account, Meta allows 4,800 requests for every time the account's content was seen in the last 24 hours. So a small or new account has less room than a big one.

## If you published too many posts

Meta's documentation does not agree with itself. The [publishing guide](https://developers.facebook.com/docs/instagram-platform/content-publishing/) says 100 posts in 24 hours, and further down, under carousels, it says 50. The page about [the limit itself](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/content_publishing_limit) says 50 too. Trust the `quota_total` that you get for your own account.

The 24 hours are counted back from now, not from midnight. If you published 50 posts between 9:00 and 10:00, you can post again from 9:00 the next day.

## If Instagram blocked you

Error 2207051 is about how your activity looks. Meta doesn't say what sets it off. The reports we found have one thing in common, many automatic posts close together: 13 in one hour in the case above, and [one every hour](https://community.zapier.com/rate-limits-125/error-instagram-api-request-limit-reached-when-using-zapier-52869) in another.

1. **Look at the profile.** Several developers say that the post [goes live anyway](https://developers.facebook.com/community/threads/888845410009663/). Another had a workflow that kept trying, and had to [delete 12 copies](https://dev.to/justjinoit/instagram-graph-api-lies-to-you-3-things-that-broke-my-automation-12n2).
2. **Turn off the workflow,** and every automatic retry.
3. **Open the Instagram app** with that account. If there is a message about the block, use it to tell Instagram that it made a mistake.
4. **Wait at least a day.** Meta gives no time. People report blocks of several days.
5. **Check the permissions of your token,** if you made it yourself. Publishing needs `instagram_business_content_publish`, or `instagram_content_publish` if you sign in through Facebook. An old token does not get a permission that you add later, so make a new one.
6. **Start again slowly,** with a few posts a day, hours apart, and with different text each time.

Some people say that posting through another app worked while the block was on. We would still slow down first, because the same number of posts can lead to the same block.

## How to avoid it

- **Spread your posts out.** A few a day with hours between them is safer than ten at once.
- **Check before you retry.** After an error, ask for the newest post on the account with `/me/media?fields=caption,timestamp&limit=1`. If it's there, stop.
- **Wait longer after each failure:** one minute, then five, then an hour. For 2207051 and 2207042, don't retry at all.
- **Don't publish the same text or picture many times.**

A queue does the first part for you. In [Zilfu](/features/scheduling), which we make, you choose your posting times once. Your automation then [asks for the next free time](/docs/api-recipes#use-the-next-free-posting-time) before it creates each post, so ten new posts don't go live at once. Our [n8n recipe](/blog/n8n-post-to-instagram-linkedin-tiktok) shows how to send posts from a workflow. Meta's limits still apply to your account, because no tool can raise them. Plans start at $19 a month, with a 7-day trial that needs no card.

If your error is "Media ID is not available", that is not a limit. Read [how to fix error 9007](/blog/instagram-error-9007).

## Sources

Checked on 26 December 2026.

- **Meta.** [Error codes](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/error-codes), [rate limits](https://developers.facebook.com/docs/graph-api/overview/rate-limiting/), [content publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/) and the [publishing limit](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/content_publishing_limit).
- **Reports from developers.** [Posts that go live after a block](https://developers.facebook.com/community/threads/888845410009663/), [a block after 13 posts](https://dev.to/justjinoit/instagram-graph-api-lies-to-you-3-things-that-broke-my-automation-12n2), and threads in the [Make](https://community.make.com/t/the-operation-failed-with-an-error-application-request-limit-reached-4-oauthexception-instagram-graph-api/10147) and [Zapier](https://community.zapier.com/rate-limits-125/error-instagram-api-request-limit-reached-when-using-zapier-52869) forums.
