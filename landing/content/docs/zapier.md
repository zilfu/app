---
title: Zapier
description: Create posts from a Zap, with text or with photos and videos from Google Drive, by pasting one block of code.
section: Automations
order: 580
updated_at: 2026-12-26
---

A Zap for Zilfu has two steps: a trigger from any app, and a **Code by Zapier** step that creates the posts. You paste the code once and don't have to change it.

You need your [Zilfu API key](/docs/automations#before-you-start) and a paid Zapier plan. On the free plan, Zapier [stops code after one second](https://help.zapier.com/hc/en-us/articles/45405528551181-Using-Code-by-Zapier), which is too short to send a file.

## Post new files from Google Drive

### 1. Choose the trigger

Create a Zap with **Google Drive → New File in Folder**. Connect your account, pick the folder, and test the trigger with a photo in it.

### 2. Add the code step

Add **Code by Zapier** and choose **JavaScript**. Under **Input Data**, add these five fields. Write the names exactly like this:

| Name       | Value                                                                    |
| ---------- | ------------------------------------------------------------------------ |
| `key`      | Your Zilfu API key                                                       |
| `networks` | The networks, separated by commas, such as `instagram, linkedin, tiktok` |
| `caption`  | The text of the post, for example the file's name from step 1            |
| `file`     | The **File** from step 1. It may say "Exists but not shown"              |
| `when`     | `draft`                                                                  |

> Anyone who can edit the Zap can see the key. Create a separate token for Zapier under **Additional tokens**, so that you can revoke it on its own.

### 3. Paste the code

Replace everything in the code box with this:

```js
const api = "https://app.zilfu.app/api";

async function zilfu(path, body) {
  const response = await fetch(api + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${inputData.key.trim()}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const answer = await response.json();
  if (!response.ok) throw new Error(`Zilfu: ${answer.message ?? response.status}`);
  return answer;
}

function typeOf(file) {
  const start = file.toString("latin1", 0, 12);
  if (start.startsWith("\xff\xd8")) return "image/jpeg";
  if (start.startsWith("\x89PNG")) return "image/png";
  if (start.endsWith("WEBP")) return "image/webp";
  if (start.endsWith("ftypqt  ")) return "video/quicktime";
  if (/ftyp(iso|mp4|avc|M4V|MSNV)/.test(start)) return "video/mp4";
  throw new Error("Use a JPEG, PNG, WebP, MP4 or MOV file.");
}

// Copies the file to Zilfu, because the networks can't open files in Zapier.
async function copyToZilfu(address) {
  const download = await fetch(address);
  if (!download.ok) throw new Error(`The file could not be downloaded (${download.status}).`);
  const file = Buffer.from(await download.arrayBuffer());
  const mime = typeOf(file);

  const { upload_url, url } = await zilfu("/media/sign", { mime });
  const upload = await fetch(upload_url, {
    method: "PUT",
    headers: { "Content-Type": mime },
    body: file,
  });
  if (!upload.ok) throw new Error(`The upload failed (${upload.status}).`);
  return { url, type: mime.split("/")[0] };
}

// 1. Find the accounts on the networks you chose.
const space = (await zilfu("/spaces")).data[0].id;
const networks = inputData.networks
  .toLowerCase()
  .split(",")
  .map((name) => name.trim());
const accounts = (await zilfu(`/spaces/${space}/accounts`)).data.filter(
  (account) => account.is_active && networks.includes(account.social),
);

// 2. Choose the time. Anything unclear, or in the past, stays a draft.
const when = (inputData.when ?? "").trim();
let time = { is_draft: true };
if (when === "now") time = {};
if (when === "queue") {
  const next = (await zilfu(`/spaces/${space}/queue`)).data[0];
  if (next) time = { at: next.timestamp_ms };
}
if (/^\d{4}-\d{2}-\d{2}T/.test(when) && Date.parse(when) > Date.now()) {
  time = { at: Date.parse(when) };
}

// 3. Copy the file, if there is one.
const media = inputData.file ? [await copyToZilfu(inputData.file)] : [];

// 4. Create one post for each account.
await zilfu(`/spaces/${space}/posts`, {
  space_id: space,
  ...time,
  items: accounts.map((account) => ({
    account_id: account.id,
    social: account.social,
    main: { content: inputData.caption, media },
    metadata: account.social === "tiktok" ? { privacy_level: "PUBLIC_TO_EVERYONE" } : {},
  })),
});

output = { posts: accounts.length, networks: accounts.map((account) => account.social).join(", ") };
```

### 4. Test it

Run the code. The draft appears in Zilfu, once for each account. If it looks right, turn the Zap on.

The code uses your first workspace, and every active account on the networks you wrote. TikTok posts are public. Pinterest doesn't work with this recipe, because each Pin needs a board.

## Post text from any app

The same code also posts text without a file. Start with any trigger, such as **Google Sheets → New Spreadsheet Row** or **RSS by Zapier → New Item in Feed**. Then add the code step as above, without the `file` field, and map the text to `caption`.

This works for LinkedIn, Facebook, Threads, and X. Instagram and TikTok need a photo or video. If your trigger has a direct link to one, map that link to `file`.

## Schedule instead of saving drafts

Change the `when` field:

| Value           | What happens                                                                                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `draft`         | Nothing goes out until you schedule it in Zilfu                                                                                                                                             |
| `queue`         | It takes your next free [posting time](/docs/scheduling#set-up-posting-times). If none is free, it is saved as a draft                                                                      |
| `now`           | It goes out right away                                                                                                                                                                      |
| A date and time | It goes out at that time. Write it like `2027-01-15T18:00:00+01:00`, where the end is your difference from UTC. Without it, the time is read as UTC. A date in the past is saved as a draft |

## If something fails

| What you see                              | What to do                                                                                                  |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| "Zilfu: Unauthenticated."                 | The key is wrong or was replaced. Copy it again                                                             |
| "Zilfu: Select at least one account."     | You have no active account on the networks you wrote. Check the spelling, or connect one in Zilfu           |
| "The file could not be downloaded"        | Test the trigger again to get a fresh file, and check that `file` holds the file itself, not a sharing link |
| "Use a JPEG, PNG, WebP, MP4 or MOV file." | The file has another format, such as HEIC, or the link opens a web page                                     |
| The step stops after 30 seconds           | The video is too large. Try a smaller file                                                                  |
