# Draft one SEO blog post

These are the instructions for the weekly SEO draft. The workflow in `.github/workflows/seo-draft.yml` runs them with Claude Code. You can also run them yourself: build a brief with `pnpm --dir landing seo:brief --out brief.json`, then ask Claude Code to follow this file with that brief.

A person reviews every draft before it is published. Your job is a draft good enough that they only need to edit it, never to fact-check it from scratch.

## Inputs

- **The brief**, a JSON file whose path you are given. It holds:
  - `newPosts`: searches no post covers yet, best first.
  - `refreshes`: searches an existing post already targets.
  - `posts`: every published post's slug and title.
  - `totals` and `range`: what the data covers.
- **A topic override**, when you are given one. Write about it instead of picking from the brief.
- **`CHANGELOG.md`** at the repository root. Its `Features` sections say what Zilfu can do today.
- **`landing/content/blog/`**, the published posts. Read two or three before you write, including one in the category you pick, and match them.
- **`landing/app/data/blog.ts`**, whose `funnelLinks` keys are the only values allowed in `funnel`.

## 1. Pick the topic

1. Go down `newPosts` in order. Take the first search that:
   - a person who could use a social media scheduler would make,
   - Zilfu can honestly help with, according to the changelog, the docs in `landing/content/docs/` or the site,
   - no post in `posts` already answers, even under other words.
2. Group the searches in `newPosts` and `refreshes` that one post would answer together, such as "linkedin carousel size" and "linkedin carousel dimensions". Target the strongest and work the others into headings and the FAQ.
3. If nothing in `newPosts` fits, pick the best fit from a feature in the latest releases of the changelog that people search for. Say so in the notes.

## 2. Research

- Every number, quote, limit and price needs a source you opened in this run: the platform's own docs first, then well-known studies. Link it inline, as the published posts do.
- Never invent a statistic, a quote, a customer or a test result. If you can't source a claim, leave it out.
- Check what Zilfu does against the changelog and `landing/content/docs/`. Never promise a feature Zilfu doesn't have.
- Look at what ranks for the target search today, and plan to answer it more directly and with better sources.

## 3. Write the post

Save it as `landing/content/blog/<slug>.md`. The slug is the target search in lowercase words joined by hyphens, without filler like "a" or "the".

Front matter, in this order:

- `title`: the target search, a year when it's time-sensitive, and a hook after a colon. Under 65 characters.
- `excerpt`: one or two sentences that answer the search with a concrete fact.
- `related`: three slugs from `posts`.
- `category`: `Guide`, `Playbook` or `Comparison`.
- `published_at` and `updated_at`: today, as `YYYY-MM-DD`.
- `read_minutes`: words in the body divided by 250, rounded.
- `author`: copy the author block from the most recent published post.
- `funnel`: two or three keys from `funnelLinks` that match the topic.
- `faq`: five to eight questions people actually ask about the topic, with sourced answers.

Body:

- Open with two or three sentences that answer the search, then a `> **Key takeaways**` list of four or five lines.
- Use `##` headings phrased as the questions people search for.
- Keep it as long as the topic needs, usually 1,500 to 3,000 words. Don't pad it.
- Mention Zilfu where it genuinely helps the reader, at most three times, and once in a `> **Worth knowing:**` note when Zilfu is one of the products being compared.
- Leave images out. Where a chart or diagram would help, add an HTML comment like `<!-- image: what it should show -->` for the reviewer.

## 4. Write the notes for the reviewer

Write Markdown to the notes file whose path you are given. It becomes the pull request description, so use these sections:

- `## Summary`: the target search and why it was picked, with its numbers from the brief: impressions, position, volume and difficulty when present.
- `## Changes`: a `### Product` subheading saying which new post this adds, and a `### Technical` subheading saying "None: content only."
- `## Before publishing`: anything the reviewer should check, such as a claim you couldn't fully confirm or an image placeholder.
- `## Also worth updating`: up to five entries from `refreshes`, each with the post's slug, the search, and one sentence on what to improve.
- `## Sources`: every link you relied on.

## Rules

- Only create the post and the notes file. Don't edit any other file.
- Write in plain, direct English. Short sentences. No hype words such as "game-changer", "unlock" or "seamless".
- If no topic in the brief is worth a post this week, don't write one. Put the reason in the notes file instead.
