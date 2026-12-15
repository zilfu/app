// Builds the topic brief the weekly SEO draft starts from: our Search Console searches, scored
// and enriched with DataForSEO volume and difficulty, plus related searches we don't show up for.
//
//   node seo/brief.ts --out brief.json
//
// Settings come from the environment; landing/.env.example lists them.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import matter from "gray-matter";
import { keywordIdeas, keywordOverview, type DataForSeoOptions } from "./dataforseo.ts";
import {
  aggregateQueries,
  rankCandidates,
  type KeywordMetrics,
  type Post,
} from "./opportunities.ts";
import { fetchSearchRows, parseServiceAccount } from "./search-console.ts";

function setting(name: string, fallback?: string): string {
  const value = process.env[name]?.trim() || fallback;

  if (value === undefined) {
    throw new Error(`Set ${name} first. landing/.env.example explains it.`);
  }

  return value;
}

function isoDay(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10);
}

function readPosts(): Post[] {
  const folder = new URL("../content/blog/", import.meta.url);

  return readdirSync(folder)
    .filter((file) => {
      return file.endsWith(".md");
    })
    .map((file) => {
      const { data } = matter(readFileSync(new URL(file, folder), "utf8"));

      return { slug: file.replace(/\.md$/, ""), title: String(data.title ?? "") };
    });
}

const days = Number(setting("SEO_DAYS", "90"));
const minImpressions = Number(setting("SEO_MIN_IMPRESSIONS", "10"));
const exclude = setting("SEO_EXCLUDE", "zilfu").split(",").filter(Boolean);
const siteUrl = setting("SEO_GSC_SITE_URL");
// Search Console needs about three days to settle its numbers.
const range = { startDate: isoDay(days + 3), endDate: isoDay(3) };

const rows = await fetchSearchRows({
  account: parseServiceAccount(setting("SEO_GSC_SERVICE_ACCOUNT")),
  siteUrl,
  ...range,
});

const queries = aggregateQueries(rows).toSorted((a, b) => {
  return b.impressions - a.impressions;
});

const posts = readPosts();

let metrics = new Map<string, KeywordMetrics>();
let ideas: KeywordMetrics[] = [];
const login = process.env.DATAFORSEO_LOGIN?.trim();
const password = process.env.DATAFORSEO_PASSWORD?.trim();

if (login && password) {
  const options: DataForSeoOptions = {
    login,
    password,
    locationCode: Number(setting("SEO_LOCATION_CODE", "2840")),
    languageCode: setting("SEO_LANGUAGE_CODE", "en"),
  };

  const known = queries
    .filter((query) => {
      return query.impressions >= minImpressions;
    })
    .map((query) => {
      return query.query;
    });

  metrics = new Map(
    (await keywordOverview(known, options)).map((item) => {
      return [item.keyword.toLowerCase(), item];
    }),
  );

  const seeds = [
    ...known.filter((query) => {
      return !exclude.some((term) => {
        return query.toLowerCase().includes(term.toLowerCase());
      });
    }),
    ...setting("SEO_SEEDS", "").split(","),
  ]
    .map((seed) => {
      return seed.trim();
    })
    .filter(Boolean)
    .slice(0, 20);

  ideas = await keywordIdeas(seeds, {
    ...options,
    minVolume: Number(setting("SEO_MIN_VOLUME", "50")),
    limit: 300,
  });
} else {
  console.error("No DataForSEO login: the brief has Search Console data only.");
}

const candidates = rankCandidates({ queries, ideas, metrics, posts, exclude, minImpressions });

const brief = {
  generatedAt: new Date().toISOString(),
  site: siteUrl,
  range,
  dataForSeo: Boolean(login && password),
  totals: {
    searches: queries.length,
    clicks: queries.reduce((sum, query) => {
      return sum + query.clicks;
    }, 0),
    impressions: queries.reduce((sum, query) => {
      return sum + query.impressions;
    }, 0),
  },
  posts,
  newPosts: candidates
    .filter((candidate) => {
      return candidate.action === "new-post";
    })
    .slice(0, 30),
  refreshes: candidates
    .filter((candidate) => {
      return candidate.action === "refresh";
    })
    .slice(0, 15),
};

const outIndex = process.argv.indexOf("--out");
const json = `${JSON.stringify(brief, null, 2)}\n`;

if (outIndex > -1 && process.argv[outIndex + 1]) {
  writeFileSync(process.argv[outIndex + 1], json);
  console.error(
    `Wrote ${brief.newPosts.length} new post ideas and ${brief.refreshes.length} refreshes to ${process.argv[outIndex + 1]}.`,
  );
} else {
  process.stdout.write(json);
}
