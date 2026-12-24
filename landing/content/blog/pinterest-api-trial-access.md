---
title: "Pinterest API: Why Only You Can See Your Pins"
excerpt: "Pins made with Trial access are only visible to you. Here is how to check it, how to get Standard access, and what to show in the video Pinterest asks for."
related:
  - how-to-schedule-pinterest-pins
  - how-to-schedule-social-media-posts-with-an-api
  - social-media-scheduling-api
category: Guide
published_at: 2026-12-24
updated_at: 2026-12-24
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
  - q: Why can't other people see the pins I create with the Pinterest API?
    a: "Your app most likely has Trial access. Pinterest makes every pin and board from a Trial app visible only to the person who created it. You see them on your own profile, so they look published. To create public pins, your app needs Standard access."
  - q: What does "Apps with Trial access may not create Pins in production" mean?
    a: "Your app has Trial access and you called the normal API address, `api.pinterest.com`. Trial apps have to create pins in the sandbox, at `api-sandbox.pinterest.com`. Those pins are only visible to you. For public pins, ask for Standard access."
  - q: How long does Pinterest take to approve Standard access?
    a: "Pinterest does not publish a time. It says that it reviews requests regularly and sends the decision by email. In one forum thread, a request from 26 August 2026 was still waiting on 11 September."
  - q: Do I need Standard access if I only post to my own account?
    a: "Yes, if you want other people to see the pins. Pinterest also asks for the video of the sign-in when you are the only user. A recording of a terminal or Postman is accepted."
  - q: Will my old pins become public after I get Standard access?
    a: "Pinterest's documentation does not say so. Trial pins behave as sandbox pins, so plan to create them again with a production token."
  - q: Can I post public pins without my own Pinterest app?
    a: "Yes. A scheduling tool uses its own approved app, so you only sign in to Pinterest. Zilfu, which we make, works this way, from its app or its API."
---

If only you can see the pins you create with the Pinterest API, your app probably has **Trial access**. Pinterest shows pins from a Trial app to their creator and to nobody else. The request succeeds and the pin appears on your profile, so nothing looks wrong until someone else opens the link.

To publish pins that everyone can see, your app needs **Standard access**. You ask for it in the developer portal and send a short video. Many requests are refused because of that video, so most of this guide is about getting it right.

> **Key takeaways**
>
> - Pins and boards from a Trial app are visible only to the person who created them.
> - Open the pin in a private browser window to check what others see.
> - Standard access needs a video that shows the full Pinterest sign-in and a real pin being created.
> - If you were refused, the video is the first thing to fix.

## Check that Trial access is the cause

1. Copy the link of a pin that you created with the API.
2. Open it in a private browser window, where you are not signed in to Pinterest.
3. If the pin does not open there, look at your app in [My apps](https://developers.pinterest.com/apps/). It shows the access level.

You may also get this error instead of a hidden pin:

```text
Apps with Trial access may not create Pins in production - use API Sandbox instead.
```

It has the same cause. You called `api.pinterest.com`, but a Trial app has to create pins at `api-sandbox.pinterest.com`.

If your app already has Standard access, check these two things:

- **The board is secret.** Only you and the people you invite can see pins on a secret board.
- **You still use a sandbox address or token.** Sandbox tokens do not work in production, and pins made in the sandbox stay there.

## What Trial and Standard access allow

|                       | Trial access            | Standard access        |
| --------------------- | ----------------------- | ---------------------- |
| Who can see your pins | Only you                | Everyone               |
| Made for              | Testing                 | Real use               |
| Request limits        | Per day, for the app    | Per minute, for a user |
| How you get it        | A form that is reviewed | A review with a video  |

Pinterest describes both on its [access tiers page](https://developers.pinterest.com/docs/key-concepts/access-tiers/).

## How to get Standard access

### 1. Get the sign-in working

Pinterest only accepts apps that use its own sign-in, called OAuth. Your app sends the person to Pinterest, they allow access, and Pinterest sends them back with a code that you exchange for a token.

In your app's settings, add the address that Pinterest sends people back to. It must match the one in your request exactly, including `https` and any slash at the end.

Do not ask for a Pinterest password or use browser cookies. Pinterest refuses apps that do.

### 2. Check the description and the privacy policy

- The description should say what the app does and match what the video shows.
- The privacy policy must be public and be about your own app or company.

### 3. Record the video

It does not have to look professional. It has to show these four things, in this order:

1. Someone starts the connection in your app, or in the tool you use.
2. The Pinterest window opens, with the permissions, and they allow access.
3. They return to your app.
4. Your app does something real through the API, such as creating a pin, and you show the result on Pinterest.

Do not send slides, a mockup or a general tour of your product. Pinterest says that these can be refused.

**You are the only user?** You still need to show the sign-in. A recording of your terminal or Postman is fine.

**You use n8n or Make?** Show the connection being created, not just the finished workflow. One n8n user [was approved](https://community.n8n.io/t/pinterest-api-trial-standard-any-success-stories-tips-for-standard-access-approval/257516) after recording the moment when the Pinterest window opens. Another recorded only the workflow and was refused.

### 4. Send the request

1. Open [My apps](https://developers.pinterest.com/apps/) and select **Upgrade** on your app.
2. Check the details and upload the video.
3. Submit it and wait for the email.

Pinterest does not say how long it takes.

### 5. Switch to production

After the approval, replace `api-sandbox.pinterest.com` with `api.pinterest.com` and create a new token. Publish one pin and open it in a private window.

## If your request was refused

These two reasons come up in [Pinterest's forum](https://community.pinterest.biz/t/my-standard-api-request-application-rejected-twice-need-clarification/43018), often together:

| Reason in the email                       | What to change                                                                           |
| ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| "Demo did not show full OAuth flow"       | Start recording before you connect. Show the Pinterest window and the return to your app |
| "Demo did not show Pinterest integration" | Show the API creating a pin, and then that pin on Pinterest                              |
| Privacy policy or description             | Make the policy public, and describe the exact use that the video shows                  |

If the **Upgrade** button is gone, or you get no reason, ask in [the forum](https://community.pinterest.biz) and give your app ID. One person in [Make's forum](https://community.make.com/t/pinterest-trial-access-vs-standard-access/50622) was approved after creating a second app with the same details and a new video.

## The way around it: use an app that is already approved

You need your own Pinterest app if you are building a product on the API. If you just want your pins to go out, you don't.

A scheduling tool has an approved app of its own. You sign in to Pinterest, choose a board, and your pins are public from the first one. [Zilfu](/channels/pinterest), which we make, does this for image and video pins:

- **By hand:** write the pin, choose the board and the time, and it goes out on its own. See [how to schedule Pinterest pins](/blog/how-to-schedule-pinterest-pins).
- **From your own code or automation:** send the pin to our API, which is on every plan. The [API quickstart](/docs/api-quickstart) has the first request.

It costs from $19 a month for 10 accounts, with a 7-day trial that needs no card. Zilfu can't create boards, so make the board on Pinterest first.

If you host Zilfu on your own server, you use your own Pinterest app, and you need Standard access as described above.

## Sources

Checked on 24 December 2026.

- **Pinterest.** [Access tiers](https://developers.pinterest.com/docs/key-concepts/access-tiers/), [sandbox](https://dev.pinterest.com/docs/developer-tools/sandbox/), [step by step guide to Standard access](https://community.pinterest.biz/t/standard-access-walkthrough-a-step-by-step-guide/52518) and [API questions](https://community.pinterest.biz/t/frequently-asked-questions-pinterest-api/2083).
- **Forums.** [The two refusal reasons](https://community.pinterest.biz/t/my-standard-api-request-application-rejected-twice-need-clarification/43018), [the "may not create Pins in production" error](https://community.pinterest.biz/t/standard-access-denied-for-my-app/40361) and [a request that waited over two weeks](https://community.pinterest.biz/t/standard-access-upgrade-still-pending-after-2-weeks/50925).
