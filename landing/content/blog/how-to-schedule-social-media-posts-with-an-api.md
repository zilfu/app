---
title: "How to Schedule Social Media Posts With an API"
excerpt: "Schedule a post with one API request, then add images, different text per network and a CSV of posts. Working curl, Node.js and Python code you can copy."
related:
  - social-media-scheduling-api
  - how-to-post-to-multiple-social-media-accounts-at-once
  - social-media-automation-tools
category: Guide
published_at: 2026-12-22
updated_at: 2026-12-30
read_minutes: 9
author:
  name: Maria
  title: Content Lead
  bio: Maria is the Content Lead at Zilfu, writing about social media scheduling, timing, and strategy.
funnel:
  - landing.features.api
  - landing.features.scheduling
  - landing.agents
faq:
  - q: Can I schedule social media posts with an API?
    a: "Yes. Connect your accounts to a scheduling tool that has an API, then send it the text, the account and a future time in one request. The tool holds the post and publishes it when the time comes. Most networks' own APIs publish immediately, so the waiting has to happen somewhere else."
  - q: Do I need a developer app on each social network?
    a: "Not when you post through a scheduling tool that has its own approved apps. You connect each account by signing in, and your script only needs the tool's API key. You need your own apps when you call the networks directly, and some developer-focused services also ask you to bring your own X credentials."
  - q: What time format does a scheduling API use?
    a: 'It depends on the API, so check before you send anything. Zilfu takes a Unix timestamp in milliseconds in the `at` field. In JavaScript that is `Date.parse("2027-01-12T09:00:00Z")`. In Python it is `int(at.timestamp() * 1000)`. Always include a time zone in the text you convert.'
  - q: Can I schedule posts from a spreadsheet?
    a: "Yes. Export the sheet as a CSV file with one row per post, then loop over the rows and send one request for each. The Python script in this guide does that, and it waits between requests so it stays under the rate limit."
  - q: What happens if a scheduled post fails?
    a: "The request that created it has already succeeded, so your script will not see an error. Listen for a webhook such as `post.failed`, or read the post again after its publishing time. In Zilfu a failed post has `status` `2` and the reason is in `metadata.error`."
  - q: Is there a free API for scheduling social media posts?
    a: "Some tools have a free tier. Our [social media API comparison](/blog/social-media-scheduling-api) lists them with their limits. Zilfu has no free plan. It includes the API in every plan, from $19 a month, with a 7-day free trial that needs no card."
---

To schedule social media posts with an API, connect your accounts to a scheduling tool, then send it one request with the text, the account and a future time. The tool keeps the post and publishes it for you, so your script can finish and your computer can be off.

This guide goes from a single `curl` request to a script that schedules a whole CSV file. The examples use the Zilfu API, because that is the one we make. The steps are much the same with other tools, but the field names and the time format differ.

> **Key takeaways**
>
> - One request is enough to schedule a post: an account, some text and a time.
> - Check the time format first. Seconds and milliseconds are easy to mix up.
> - Test with drafts. In many APIs, a request without a time publishes at once.
> - A successful request means the post was saved, not that it was published. Check afterwards.

## Can you schedule posts with the networks' own APIs?

Mostly not. Facebook Pages accept a future publishing time in their API. Instagram, Threads, TikTok, LinkedIn and Pinterest publish as soon as you ask, so you would need to store the post, run a job at the right minute, refresh the logins and retry failures yourself. Our [social media API comparison](/blog/social-media-scheduling-api) goes through each network and its limits.

A scheduling API does that part for you. You make one kind of request, whatever the network.

Calling the networks directly still makes sense when you only post to one of them, you want to publish right away, and you are happy to go through its app review.

## What you need

- An account on a scheduling tool with an API. For Zilfu, the [free trial](/pricing) is enough.
- At least one connected social account. You do this in the app, not with the API.
- Your API key. In Zilfu, open **Settings → REST API** and select **Copy**.
- `curl` for the first steps, then Node.js 18 or newer, or Python 3.11 or newer.

Keep the key out of your code. Put it in an environment variable:

```bash
export ZILFU_TOKEN="your-api-key"
```

Anyone who has the key can post as you, so never put it in a web page, a mobile app or a public repository.

## Step 1: Find your account ID

A post has to know which account it belongs to. First list your workspaces, which the API calls spaces:

```bash
curl https://app.zilfu.app/api/spaces \
  -H "Authorization: Bearer $ZILFU_TOKEN" \
  -H "Accept: application/json"
```

Then list the accounts in one of them. Replace `42` with your own space ID:

```bash
curl https://app.zilfu.app/api/spaces/42/accounts \
  -H "Authorization: Bearer $ZILFU_TOKEN" \
  -H "Accept: application/json"
```

Each account has an `id` and a `social` value, such as `linkedin` or `threads`. You need both.

## Step 2: Save a draft

Start with a draft, so a mistake cannot reach your followers:

```bash
curl https://app.zilfu.app/api/spaces/42/posts \
  -H "Authorization: Bearer $ZILFU_TOKEN" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{
    "space_id": 42,
    "is_draft": true,
    "items": [
      {
        "account_id": 310,
        "social": "linkedin",
        "main": { "content": "Testing the API." }
      }
    ]
  }'
```

Open [Posts](/docs/posts) in Zilfu and you will find it under **Drafts**.

## Step 3: Schedule the post

Replace `is_draft` with `at`. This post goes out on 12 January 2027 at 09:00 UTC:

```bash
curl https://app.zilfu.app/api/spaces/42/posts \
  -H "Authorization: Bearer $ZILFU_TOKEN" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{
    "space_id": 42,
    "at": 1799744400000,
    "items": [
      {
        "account_id": 310,
        "social": "linkedin",
        "main": { "content": "New onboarding is live." }
      }
    ]
  }'
```

`at` is a Unix timestamp in milliseconds. If you send seconds by mistake, you get a date in January 1970. That is in the past, so the post counts as due and goes out right away.

Leaving out both `at` and `is_draft` also publishes the post right away.

## Step 4: Add an image and post to several networks

An image takes two extra requests. You ask for an upload address, send the file there, and then use its URL in the post. This Node.js script does all of it and schedules one post each for LinkedIn, Threads and Instagram, with different text for each. It needs no packages.

Save it as `schedule.mjs`, next to an image called `launch.jpg`:

```js
import { readFile } from "node:fs/promises";

const API = "https://app.zilfu.app/api";

const headers = {
  Authorization: `Bearer ${process.env.ZILFU_TOKEN}`,
  Accept: "application/json",
  "Content-Type": "application/json",
};

async function call(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers,
    body: body && JSON.stringify(body),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(`${response.status} ${JSON.stringify(result.errors ?? result.message)}`);
  }

  return result;
}

async function upload(file, mime) {
  const { upload_url, url } = await call("/media/sign", { mime });

  const response = await fetch(upload_url, {
    method: "PUT",
    headers: { "Content-Type": mime },
    body: await readFile(file),
  });

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status}`);
  }

  return url;
}

// 1. Find the workspace and its accounts.
const { data: spaces } = await call("/spaces");
const space = spaces[0].id;
const { data: accounts } = await call(`/spaces/${space}/accounts`);

const accountFor = (social) => {
  const account = accounts.find((candidate) => candidate.social === social);

  if (!account) {
    throw new Error(`No ${social} account is connected.`);
  }

  return account.id;
};

// 2. Upload the image once and reuse its URL.
const image = { url: await upload("launch.jpg", "image/jpeg"), type: "image" };

// 3. Schedule one post per network, each with its own text.
const { data: posts } = await call(`/spaces/${space}/posts`, {
  space_id: space,
  at: Date.parse("2027-01-12T09:00:00Z"),
  items: [
    {
      account_id: accountFor("linkedin"),
      social: "linkedin",
      main: {
        content: "We rebuilt our onboarding. Here is what changed and why.",
        media: [image],
      },
    },
    {
      account_id: accountFor("threads"),
      social: "threads",
      main: { content: "New onboarding is live. Three steps instead of nine." },
    },
    {
      account_id: accountFor("instagram"),
      social: "instagram",
      main: { content: "New onboarding is live. Link in bio.", media: [image] },
    },
  ],
});

for (const post of posts) {
  console.log(post.id, post.account_id, post.scheduled_at);
}
```

Run it:

```bash
node schedule.mjs
```

It prints one line per post, with the post ID, the account ID and the time.

Two details in this request matter:

- **Each network checks its own rules.** Instagram needs at least one image or video. Threads does not.
- **It is all or nothing.** If one entry is not valid, no post is created. You can fix the entry and send the whole request again without making duplicates.

Working in TypeScript? The [`@zilfu/sdk`](https://www.npmjs.com/package/@zilfu/sdk) package has types for the same requests. Our [SDK guide](/docs/sdk) shows how to use it.

## Step 5: Schedule many posts from a CSV file

Most people plan posts in a spreadsheet. Export yours as `posts.csv` with these three columns:

```csv
account_id,publish_at,text
310,2027-01-13T09:00:00+01:00,"Three things we changed in onboarding, and why."
311,2027-01-13T12:30:00+01:00,"Shorter onboarding is live."
```

Write the time zone in every row. `+01:00` is Paris in winter, and `Z` is UTC. Without one, the time depends on the computer that runs the script.

This Python script sends one request per row. It needs `pip install requests`:

```python
import csv
import os
import time
from datetime import datetime

import requests

API = "https://app.zilfu.app/api"
SPACE = 42

session = requests.Session()
session.headers.update({
    "Authorization": f"Bearer {os.environ['ZILFU_TOKEN']}",
    "Accept": "application/json",
})


def call(method, path, **kwargs):
    while True:
        response = session.request(method, f"{API}{path}", timeout=30, **kwargs)

        if response.status_code != 429:
            break

        time.sleep(int(response.headers.get("Retry-After", 60)))

    if not response.ok:
        raise RuntimeError(f"{response.status_code} {response.text}")

    return response.json()


accounts = {
    account["id"]: account["social"]
    for account in call("GET", f"/spaces/{SPACE}/accounts")["data"]
}

with open("posts.csv", newline="") as file:
    for row in csv.DictReader(file):
        account_id = int(row["account_id"])
        at = datetime.fromisoformat(row["publish_at"])

        created = call("POST", f"/spaces/{SPACE}/posts", json={
            "space_id": SPACE,
            "at": int(at.timestamp() * 1000),
            "items": [{
                "account_id": account_id,
                "social": accounts[account_id],
                "main": {"content": row["text"]},
            }],
        })

        print(created["data"][0]["id"], row["publish_at"], row["text"][:40])
        time.sleep(2)
```

The two seconds between posts are there on purpose. Zilfu allows 30 requests a minute that create or change posts, and 120 requests a minute overall. If you go over, the answer is `429` with a `Retry-After` header that says how many seconds to wait. The script reads it and tries again.

## Step 6: Check that the posts went out

When a request succeeds, the post is saved. It can still fail later, for example because a login expired or the network refused the video. Your script will not know unless you check.

The simplest check is to list the failed posts:

```bash
curl "https://app.zilfu.app/api/spaces/42/posts?status=2" \
  -H "Authorization: Bearer $ZILFU_TOKEN" \
  -H "Accept: application/json"
```

The reason is in `metadata.error`. Fix the problem, then ask Zilfu to publish the post again:

```bash
curl -X POST https://app.zilfu.app/api/spaces/42/posts/8821/retry \
  -H "Authorization: Bearer $ZILFU_TOKEN" \
  -H "Accept: application/json"
```

If you have a server, a webhook is better, because you do not have to keep asking. Zilfu can send `post.published` and `post.failed` to an address you choose. Check the signature on each message before you trust it. Our [webhooks guide](/docs/webhooks) has the code.

## Five mistakes to avoid

1. **Repeating a request after a timeout.** The posts may already exist, and you would publish twice. List the scheduled posts first.
2. **Using times without a time zone.** A script that works on your laptop can post hours early on a server set to UTC.
3. **Sending the same text everywhere.** Lengths and habits differ between networks. You can send different text for each one in the same request, so use that.
4. **Sharing one key between scripts.** Create one token per script. If one leaks, you can revoke it without stopping the others.
5. **Skipping the review step.** If someone should read posts before they go out, use a key that belongs to a person with the **Creator** role. Their posts wait for [approval](/docs/approvals), including the ones sent with the API.

## Where Zilfu fits, and where it does not

Zilfu suits you if you or your team post to your own accounts and want to automate part of it. Posts from the API land in the same calendar as posts written by hand, so anyone on the team can see, move or approve them. The [API, webhooks, command line tool and MCP server](/features/api) are in every plan. Plans start at $19 a month for 10 accounts.

It is not the right choice in these cases:

- **You are building posting into your own product.** If thousands of customers need to connect their accounts, look at services made for that, such as Ayrshare, bundle.social or Post for Me. Our guide to [Ayrshare alternatives](/blog/best-ayrshare-alternatives) compares them by price.
- **You need Mastodon or Reddit.** You can connect Instagram, Facebook, Threads, TikTok, YouTube, LinkedIn, Pinterest, X and Bluesky.
- **You need to connect accounts by API.** In Zilfu, that only happens in the app.

Our [comparison of social media scheduling APIs](/blog/social-media-scheduling-api) covers eight tools, their limits and their prices.

## Sources

We ran both scripts on 22 December 2026 against a test copy of Zilfu.

- **Zilfu.** [API quickstart](/docs/api-quickstart), [API recipes](/docs/api-recipes), [API errors](/docs/api-errors), [rate limits](/docs/rate-limits) and [webhooks](/docs/webhooks).
- **Meta.** [Page feed reference, with `scheduled_publish_time`](https://developers.facebook.com/docs/graph-api/reference/page/feed/).
