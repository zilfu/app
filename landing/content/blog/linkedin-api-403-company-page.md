---
title: "LinkedIn API 403: Fix Posting to a Company Page"
excerpt: "LinkedIn refuses company page posts until your app has the right product, permission and page role. Check the five causes, then ask for API access."
related:
  - how-to-schedule-social-media-posts-with-an-api
  - social-media-scheduling-api
  - best-time-to-post-on-linkedin
category: Guide
published_at: 2026-12-24
updated_at: 2026-12-27
read_minutes: 7
author:
  name: Maria
  title: Content Lead
  bio: Maria is the Content Lead at Zilfu, writing about social media scheduling, timing, and strategy.
funnel:
  - landing.features.api
  - landing.features.multiple-accounts
  - landing.agents
faq:
  - q: Why does LinkedIn return 403 when I post to a company page?
    a: 'Something is missing: the `w_organization_social` permission, a role on the page, or both. That permission comes with the Community Management API, which LinkedIn has to approve. The "Share on LinkedIn" product only lets you post to your own profile.'
  - q: What does "Scope w_organization_social is not authorized for your application" mean?
    a: "Your app asked for the permission to post as a page, but LinkedIn has not given that permission to the app. Ask for the Community Management API in the developer portal. Until then, take `w_organization_social` out of the request, and you can still post to your own profile."
  - q: Why is the Community Management API grayed out in my app?
    a: "It has to be the only product on the app. If your app already has another one, such as Share on LinkedIn or Sign In with LinkedIn, the button is disabled. Create a new app, connect it to the same company page, and request it there first."
  - q: Can I get the Community Management API as a private person?
    a: "No. LinkedIn only gives it to registered legal organizations, for commercial use. It also refuses requests from a personal email address."
  - q: How long does LinkedIn take to approve API access?
    a: "LinkedIn does not give a time for the Community Management API. For its advertising API, it says that a review can take up to 30 business days."
  - q: Can I post to a LinkedIn company page without my own API access?
    a: "Yes. Use a tool that LinkedIn has already approved. You sign in with a profile that is an admin of the page and choose the page. Zilfu, which we make, works this way."
---

If LinkedIn answers with a 403 when you post to a company page, **your app or your profile is not allowed to post as that page**. Posting to your own profile can work with the same code, because it needs a different permission that anyone can get.

For a page, you need three things at once: a product that LinkedIn has to approve, the `w_organization_social` permission, and a role on the page. This guide shows how to find the missing one, and how to get the approval.

> **Key takeaways**
>
> - "Share on LinkedIn" is for your own profile. Company pages need the Community Management API.
> - The person who signs in must have the right role on the page.
> - After a change, sign in again. An old token does not get new permissions.
> - Only registered organizations can get the Community Management API.

## What the errors look like

```text
403 ACCESS_DENIED
Not enough permissions to access: POST /posts
```

```text
unauthorized_scope_error
Scope "w_organization_social" is not authorized for your application
```

The first one comes when you try to post. The second one comes earlier, when you sign in, and means that your app does not have the permission yet.

## Find the cause

Check these in order:

| Check                                                          | If not                                                       |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| 1. Your app lists the **Community Management API** as approved | [Ask for it](#how-to-get-the-community-management-api)       |
| 2. You ask for `w_organization_social` when people sign in     | Add it to the list of scopes                                 |
| 3. The token is newer than the approval                        | Sign in again. A token keeps the permissions it started with |
| 4. Your profile has a role on the page                         | Ask an admin of the page to add you                          |
| 5. The author is the page and not a person                     | Use `urn:li:organization:` and the ID of the page            |

You can see the first one in the [developer portal](https://developer.linkedin.com), under **My apps**, your app, **Products**. LinkedIn's [token check](https://learn.microsoft.com/en-us/linkedin/shared/authentication/token-introspection) shows which permissions a token has.

For the fourth one, [LinkedIn's documentation](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api) accepts these roles: `ADMINISTRATOR`, `CONTENT_ADMIN` and `DIRECT_SPONSORED_CONTENT_POSTER`. Being an employee, or following the page, is not enough.

If all five are fine, check the `Linkedin-Version` header. LinkedIn retires old versions, so use a recent month, such as `202611`. We keep a list of [when each version ends](/blog/social-media-api-changes).

### Which product gives which permission

| Product in the portal    | Permission              | Lets you post to | Approval                     |
| ------------------------ | ----------------------- | ---------------- | ---------------------------- |
| Share on LinkedIn        | `w_member_social`       | Your profile     | None                         |
| Community Management API | `w_organization_social` | Company pages    | LinkedIn reviews the request |

## How to get the Community Management API

### Before you ask

LinkedIn checks all of these. A mistake can cost you the request, and [you can't apply again with the same app](https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review).

- **A registered organization.** LinkedIn does not accept private people.
- **A business email address** that you have confirmed. Personal addresses are refused.
- **The legal name, address, website and privacy policy** of the organization.
- **A company page** for the same organization. A super admin of that page has to verify your app.
- **An app name with no part of the LinkedIn or Microsoft names,** such as "Linked" or "In", and none of their logos.

### Step 1: Create a new app only for this

The Community Management API has to be the only product on the app. If you already added **Share on LinkedIn** or **Sign In with LinkedIn**, the request button is gray. Create a new app, connect it to your company page, and don't add anything else.

### Step 2: Verify the app

In the app's settings, create the verification link and send it to a super admin of the page. They have to open it and confirm.

### Step 3: Ask for the Development tier

Under **Products**, request the Community Management API and fill in the form. Describe what you will do in plain words, such as "publish and schedule posts on our own company pages".

With this tier you can already post. The limits are 500 requests a day for the app and 100 a day for each person, and LinkedIn expects you to finish building within 12 months.

### Step 4: Ask for the Standard tier

You need this one for real use with many people. LinkedIn asks for a description, a test login and a screen recording. For an app that manages pages, the recording has to show:

1. Someone connecting their page, with the full LinkedIn sign-in
2. A post being published to the page from your app
3. How your app shows a comment on that post
4. Which details of the person who commented your app shows

If your app doesn't do one of these, say so in the recording. Speak while you record, and close all other windows.

### If you are refused

Create a new app, fix what was wrong, and send a new request from there. If you think it was a mistake, use LinkedIn's [contact form](https://www.linkedin.com/help/linkedin/ask/dsapi) and choose **Vetting Appeal**.

## If you use n8n or Make

- **n8n on your own server:** you bring your own LinkedIn app, so everything above applies to you. If you only post to your profile, turn off **Organization Support** in the [LinkedIn credential](https://docs.n8n.io/integrations/builtin/credentials/linkedin), so that n8n stops asking for the page permission.
- **n8n Cloud:** you can connect without an app of your own. Select **Connect my account**.
- **Make:** if you get a 403, delete the connection and create it again, and check that the LinkedIn window asks for more than your name and photo. One user [found that it didn't](https://community.make.com/t/linkedin-connection-403-not-enough-permissions-to-access/26598).

## Post to a company page without your own approval

You need your own approval if you are building a product for others. If you want to publish on your company's page, a tool that LinkedIn has already approved is quicker.

[Zilfu](/channels/linkedin), which we make, connects your profile and your company pages with one sign-in. You need to be an admin of the page. After that you can:

- write and schedule posts with text, images, a video or a [PDF carousel](/docs/linkedin#post-a-pdf-carousel), for the page, your profile or both
- ask someone to [approve a post](/features/approvals) before it goes out
- post from n8n, Make or your own code with [our API](/docs/api-quickstart), using a key and not a LinkedIn app

It costs from $19 a month for 10 accounts, with a 7-day trial that needs no card. Polls and mentions of people are not possible.

If you host Zilfu on your own server, you use your own LinkedIn app, and you need the approval described above.

## Sources

Checked on 24 December 2026.

- **LinkedIn.** [Posts API](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api), [app review](https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review), [limits of each tier](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-api-migration-guide), [support guide](https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide) and [open permissions](https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access).
- **Forums.** The [n8n thread on the scope error](https://community.n8n.io/t/linkedin-oauth-unauthorized-scope-w-organization-social-when-connecting-organization-page/127405) and the [Make thread on the 403](https://community.make.com/t/linkedin-connection-403-not-enough-permissions-to-access/26598).
