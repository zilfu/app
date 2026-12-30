---
title: Connect networks
description: Create the developer apps that let your own Zilfu server publish to each social network.
section: Self-hosting
order: 810
updated_at: 2026-12-30
---

Each network asks you to register an app before your server may publish. You do this once for each network, and only for the networks you use. Only [Bluesky](#connect-bluesky) works without an app.

## How it works

For every network:

1. Create an app in the network's developer portal.
2. Add this redirect address, with your own domain. It is the same for all networks:

   ```
   https://social.example.com/oauth/callback
   ```

3. Request the permissions listed below.
4. Copy the app's id and secret into your `.env` file. For example, for Instagram:

   ```bash
   INSTAGRAM_CLIENT_ID=your-app-id
   INSTAGRAM_CLIENT_SECRET=your-app-secret
   ```

5. Run `docker compose up -d`. You can now choose the network in **Settings → Accounts**.

Some portals also ask for a website and a privacy policy. Use your own, not the ones of zilfu.app.

## What to expect from each network

The rules below are for an app that only you and your team use. If other people connect their accounts too, most networks have to review your app.

| Network   | Before your posts are public                                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Instagram | No review. Add your account as a tester, and accept the invitation on Instagram                                                      |
| Facebook  | No review for your own Pages, but you must publish the app in the portal. Until then, only you can see the posts                     |
| Threads   | No review. Add your account as a tester, and accept the invitation on Threads                                                        |
| TikTok    | TikTok has to audit your app. Until then, you can only post to a private account                                                     |
| LinkedIn  | LinkedIn has to approve your app, and only accepts registered organizations with a LinkedIn Page                                     |
| Pinterest | Pinterest has to give your app Standard access. Until then, only you can see the pins                                                |
| YouTube   | No review. Zilfu starts every video as Private, so change **Privacy** in the post to make it public                                  |
| X         | No review, but X [charges for every post](https://docs.x.com/x-api/getting-started/pricing). You buy credits in the developer portal |
| Bluesky   | No review and no portal. You only need a [key of your own](#connect-bluesky)                                                         |

Networks change their rules often, so check their portal as well.

## Settings and permissions

Add `CLIENT_ID` and `CLIENT_SECRET` to the start shown here. TikTok uses `TIKTOK_CLIENT_KEY` instead of `TIKTOK_CLIENT_ID`.

| Network   | Portal                                                   | Settings start with | Permissions                                                                                                                                                            |
| --------- | -------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instagram | [Meta for Developers](https://developers.facebook.com)   | `INSTAGRAM_`        | `instagram_business_basic`, `instagram_business_content_publish`, `instagram_business_manage_insights`, `instagram_business_manage_comments`                           |
| Facebook  | [Meta for Developers](https://developers.facebook.com)   | `FACEBOOK_`         | `pages_show_list`, `pages_manage_posts`, `pages_read_engagement`, `pages_read_user_content`, `pages_manage_engagement`, `pages_manage_metadata`, `business_management` |
| Threads   | [Meta for Developers](https://developers.facebook.com)   | `THREADS_`          | `threads_basic`, `threads_content_publish`, `threads_manage_insights`, `threads_manage_replies`, `threads_read_replies`                                                |
| TikTok    | [TikTok for Developers](https://developers.tiktok.com)   | `TIKTOK_`           | `user.info.basic`, `user.info.profile`, `video.publish`, `video.upload`, `video.list`                                                                                  |
| LinkedIn  | [LinkedIn Developers](https://developer.linkedin.com)    | `LINKEDIN_`         | `r_basicprofile`, `w_member_social`, `w_organization_social`, `rw_organization_admin`, `r_organization_social`, `r_member_postAnalytics`                               |
| Pinterest | [Pinterest Developers](https://developers.pinterest.com) | `PINTEREST_`        | `user_accounts:read`, `boards:read`, `boards:write`, `pins:read`, `pins:write`, and the `_secret` version of the last four                                             |
| YouTube   | [Google Cloud](https://console.cloud.google.com)         | `YOUTUBE_`          | `youtube.readonly`, `youtube.upload`                                                                                                                                   |
| X         | [X Developers](https://developer.x.com)                  | `X_`                | `tweet.read`, `tweet.write`, `users.read`, `offline.access`, `media`                                                                                                   |

- **Instagram:** use the product called "Instagram API with Instagram Login".
- **TikTok:** verify the domain of your images and videos. This is your Zilfu domain, or the one in `AWS_URL` if you use a bucket.
- **LinkedIn:** request the product called "Community Management API".
- **YouTube:** in Google Cloud, set the app to **In production**. If you leave it in **Testing**, you have to reconnect every seven days. Google may warn that your app is not verified when you connect. This is normal for an app of your own.

## Connect Bluesky

Bluesky has no developer portal, so you make the key yourself. Your Zilfu needs an `https` address that Bluesky can reach.

1. Create a key on your server:

   ```bash
   openssl ecparam -name prime256v1 -genkey -noout | openssl pkcs8 -topk8 -nocrypt -outform DER | base64 | tr -d '\n'
   ```

2. Put the result in `BLUESKY_PRIVATE_KEY`, on one line.
3. Run `docker compose up -d`, and choose **Bluesky** in **Settings → Accounts**.

Keep the key safe. If you change it, or change `APP_URL`, every Bluesky account has to connect again.

## Get comments right away

Zilfu checks for new comments once an hour. Instagram, Facebook, and Threads can also send them at once.

1. Choose a random word for each network and set it, for example `INSTAGRAM_WEBHOOK_VERIFY_TOKEN=a-random-word`.
2. In the Meta portal, add a webhook with the address below and the same word.

| Network   | Address                                         | Field      |
| --------- | ----------------------------------------------- | ---------- |
| Instagram | `https://social.example.com/webhooks/instagram` | `comments` |
| Facebook  | `https://social.example.com/webhooks/facebook`  | `feed`     |
| Threads   | `https://social.example.com/webhooks/threads`   | `replies`  |

## A network does not connect

- **"Redirect URI" error on the network's page:** the address in the portal must match yours exactly, including `https://`.
- **"didn't grant every permission Zilfu needs":** the app is missing a permission from the table, or you unticked one.
- **It works for you but not for others:** the app is still in test mode, or the network has not reviewed it yet.
