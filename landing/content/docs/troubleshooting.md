---
title: Troubleshooting
description: Find out why a post failed, fix it, and send it again. Also covers connections, sign-in, and missing posts.
section: Using Zilfu
order: 295
updated_at: 2026-12-27
---

## A post failed

Open [Posts](/posts) and select the **Errors** tab. Each post shows the reason. The person who wrote it also gets an email.

Zilfu has already tried up to three times before a post lands here, so something needs your attention.

| The message says                                          | Why                                                           | What to do                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| "no longer accepts the connection"                        | The connection ended                                          | [Reconnect the account](/docs/accounts#reconnect-an-account), then retry                           |
| "refused to publish this post"                            | A permission is missing, or the network limits the account    | Reconnect and allow everything. If it still fails, look for a warning in the network's own app     |
| "is paused, so this post could not go out"                | You paused the account, or your plan ended                    | [Switch it back on](/docs/accounts#pause-an-account) or [choose a plan](/docs/billing), then retry |
| "does not accept" an image or video, "Crop it", "Trim it" | The file does not fit the network                             | Fix the file. See [Media](/docs/media#fix-a-problem-with-a-file)                                   |
| "cannot exceed … characters"                              | The text is too long                                          | Shorten it                                                                                         |
| "daily limit" or "daily upload allowance"                 | The network limits how much all Zilfu users can post in a day | Try again later or tomorrow. Reconnecting does not help                                            |
| "timed out"                                               | The network took too long to answer                           | **Look on the network first**, in case the post is there. Retry only if it is not                  |

Messages that belong to one network are on its [network page](/docs/networks).

## Retry a failed post

1. Fix the cause.
2. Select **Retry** on the post. It goes out right away.

To send it later, open the post and choose a new time.

You can retry posts you wrote. Owners and managers can retry everyone's. Either way, your [role](/docs/team#roles) must be able to publish. Moving a failed post in the calendar does not send it again.

## A post did not go out, and there is no error

- **It is waiting for approval.** Look in [Approvals](/approvals).
- **It is a draft.** Look in the **Drafts** tab and give it a time.
- **The time is in another timezone.** The calendar uses your computer's timezone, and posting times use your organization's. See [Scheduling](/docs/scheduling#set-the-timezone).
- **It is still processing.** Videos can take several minutes.

## A TikTok or YouTube post is live, but nobody can see it

It was published as private. Posts created with the API or an AI assistant are private on these networks unless you ask for something else. Change it in the network's app, and see [TikTok](/docs/tiktok) or [YouTube](/docs/youtube) for next time.

## I can't connect an account

| Message                                             | What to do                                                                                  |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| "Connection was cancelled or not authorized."       | Try again and finish the sign-in                                                            |
| "didn't grant every permission Zilfu needs"         | Try again and leave every box ticked                                                        |
| "already connected to another workspace"            | Delete it from the other workspace first. If it is not yours, ask the person who manages it |
| "That was @one, not @other."                        | You are signed in to the wrong account. Switch accounts on the network, then try again      |
| "Instagram requires a Business or Creator account." | Change the account type in the Instagram app                                                |
| "No Facebook Pages were shared with Zilfu."         | Try again and tick your Pages                                                               |
| "You've reached the … plan limit"                   | [Delete an account](/docs/accounts#delete-an-account) or choose a larger plan               |

## I can't confirm my email address

Enter the 6-digit code from the email on the page that asks for it. You can read the email on any device. The link in the email only works on a device where you are signed in to Zilfu.

The code and the link work for one hour. If they have expired, or no email arrives, look in your spam folder, then select **Send a new code**. Only the code in the newest email works.

After 5 wrong codes, wait an hour or open the link instead.

## I forgot my password

1. On the [sign-in page](https://app.zilfu.app/signin), select **Forgot password?**
2. Enter your email address.
3. Open the link in the email and choose a new password.

The link works once, for one hour. If no email arrives, look in your spam folder, and check that you used the address of your account.

A new password signs you out on every device. Your API keys keep working, unless you had never confirmed your email address. In that case, copy the new key from [Settings → REST API](/settings/api).

## I can't see a button or a page

Your role decides what you see. For example, only owners and managers see **Settings → Accounts**, and only the owner can share reports. See [Roles](/docs/team#roles).

## I can't edit a post

- **Someone else wrote it.** Only owners and managers can edit posts that others wrote. See [Roles](/docs/team#roles).
- **It is waiting for approval.** The writer can select [**Withdraw to edit**](/docs/approvals#take-a-post-back).
- **It is already published.** Change it on the network itself.

## My assistant or script stopped working

| Error | Why                                 | What to do                                                     |
| ----- | ----------------------------------- | -------------------------------------------------------------- |
| `401` | The API key was replaced or deleted | Copy the current key from [Settings → REST API](/settings/api) |
| `402` | There is no active plan             | The owner [chooses a plan](/docs/billing)                      |
| `403` | Your role does not allow it         | Ask an owner or manager                                        |

See [API errors](/docs/api-errors) for more.

## Still stuck?

Email [info@zilfu.app](mailto:info@zilfu.app). Include the workspace name, the post, and the exact message.
