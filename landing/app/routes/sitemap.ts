import { EnumChangefreq, SitemapStream, streamToPromise, type SitemapItemLoose } from "sitemap";
import { getBlogSitemapEntries } from "~/lib/blog.server";
import { getChangelogUpdatedAt } from "~/lib/changelog.server";
import { getDocsSitemapEntries } from "~/lib/docs.server";
import { getLegalPage } from "~/lib/legal.server";
import { siteOrigin } from "~/lib/meta";

const { WEEKLY: weekly, MONTHLY: monthly } = EnumChangefreq;

type Page = [url: string, lastmod: string, priority: number, changefreq: EnumChangefreq];

// The pages without front matter, with the day their text last changed. Google ignores the dates
// when they are wrong, so change the date with the page. The others are added below.
const pages: Page[] = [
  ["/", "2026-12-28", 1.0, weekly],
  ["/pricing", "2026-12-28", 0.9, weekly],
  ["/for/agencies", "2026-12-28", 0.9, weekly],
  ["/for/business", "2026-12-28", 0.9, weekly],
  ["/agents", "2026-12-28", 0.7, weekly],
  ["/vs", "2026-12-28", 0.8, weekly],
  ["/vs/buffer", "2026-12-28", 0.8, weekly],
  ["/vs/hootsuite", "2026-12-28", 0.8, weekly],
  ["/vs/later", "2026-12-28", 0.8, weekly],
  ["/vs/metricool", "2026-12-28", 0.8, weekly],
  ["/vs/sendible", "2026-12-28", 0.8, weekly],
  ["/vs/sprout-social", "2026-12-28", 0.8, weekly],
  ["/vs/pallyy", "2026-12-28", 0.8, weekly],
  ["/vs/agorapulse", "2026-12-28", 0.8, weekly],
  ["/vs/planoly", "2026-12-28", 0.8, weekly],
  ["/vs/loomly", "2026-12-28", 0.8, weekly],
  ["/vs/socialbee", "2026-12-28", 0.8, weekly],
  ["/vs/publer", "2026-12-28", 0.8, weekly],
  ["/vs/socialpilot", "2026-12-28", 0.8, weekly],
  ["/vs/vista-social", "2026-12-28", 0.8, weekly],
  ["/vs/planable", "2026-12-28", 0.8, weekly],
  ["/vs/postiz", "2026-12-28", 0.8, weekly],
  ["/vs/mixpost", "2026-12-28", 0.8, weekly],
  ["/features/link-in-bio", "2026-12-28", 0.8, weekly],
  ["/features/first-comment", "2026-12-28", 0.8, weekly],
  ["/features/client-links", "2026-12-28", 0.8, weekly],
  ["/features/inbox", "2026-12-28", 0.8, weekly],
  ["/features/approvals", "2026-12-28", 0.8, weekly],
  ["/features/scheduling", "2026-12-28", 0.8, weekly],
  ["/features/analytics", "2026-12-28", 0.8, weekly],
  ["/features/team", "2026-12-28", 0.8, weekly],
  ["/features/multiple-accounts", "2026-12-28", 0.8, weekly],
  ["/features/api", "2026-12-28", 0.8, weekly],
  ["/features/ai-assistant", "2026-12-28", 0.8, weekly],
  ["/channels/facebook", "2026-12-28", 0.7, weekly],
  ["/channels/instagram", "2026-12-28", 0.7, weekly],
  ["/channels/threads", "2026-12-28", 0.7, weekly],
  ["/channels/tiktok", "2026-12-28", 0.7, weekly],
  ["/channels/linkedin", "2026-12-28", 0.7, weekly],
  ["/channels/pinterest", "2026-12-28", 0.7, weekly],
  ["/channels/x", "2026-12-28", 0.7, weekly],
  ["/channels/youtube", "2026-12-30", 0.7, weekly],
  ["/channels/bluesky", "2026-12-30", 0.7, weekly],
  ["/tools", "2026-12-28", 0.8, weekly],
  ["/tools/character-counter", "2026-12-28", 0.7, monthly],
  ["/tools/instagram-font-generator", "2026-12-28", 0.7, monthly],
  ["/tools/instagram-line-break-generator", "2026-12-28", 0.7, monthly],
  ["/tools/engagement-rate-calculator", "2026-12-28", 0.7, monthly],
  ["/tools/hashtag-counter", "2026-12-28", 0.7, monthly],
  ["/tools/thread-splitter", "2026-12-28", 0.7, monthly],
  ["/tools/utm-builder", "2026-12-28", 0.7, monthly],
  ["/tools/social-media-image-sizes", "2026-12-28", 0.7, monthly],
  ["/tools/image-resizer", "2026-12-28", 0.7, monthly],
  ["/tools/instagram-grid-maker", "2026-12-28", 0.7, monthly],
];

function newest(entries: { updatedAt: string }[]): string {
  return entries.reduce((latest, { updatedAt }) => {
    return updatedAt > latest ? updatedAt : latest;
  }, "");
}

function links(): SitemapItemLoose[] {
  const changelogUpdatedAt = getChangelogUpdatedAt();
  const docs = getDocsSitemapEntries();
  const articles = getBlogSitemapEntries();

  return [
    ...pages.map(([url, lastmod, priority, changefreq]) => {
      return { url, lastmod, priority, changefreq };
    }),
    ...(["privacy", "terms"] as const).map((slug) => {
      return {
        url: `/${slug}`,
        lastmod: getLegalPage(slug).updatedAt,
        priority: 0.3,
        changefreq: monthly,
      };
    }),
    ...(changelogUpdatedAt
      ? [{ url: "/changelog", lastmod: changelogUpdatedAt, priority: 0.6, changefreq: weekly }]
      : []),
    { url: "/docs", lastmod: newest(docs), priority: 0.8, changefreq: weekly },
    ...docs.map(({ slug, updatedAt }) => {
      return {
        url: `/docs/${slug}`,
        lastmod: updatedAt,
        priority: 0.7,
        changefreq: monthly,
      };
    }),
    { url: "/blog", lastmod: newest(articles), priority: 0.6, changefreq: weekly },
    ...articles.map(({ slug, updatedAt }) => {
      return {
        url: `/blog/${slug}`,
        lastmod: updatedAt,
        priority: 0.5,
        changefreq: monthly,
      };
    }),
  ];
}

let xml: Promise<string> | undefined;

export function loader() {
  xml ??= (() => {
    const stream = new SitemapStream({
      hostname: siteOrigin,
      xmlns: { news: false, xhtml: false, image: false, video: false },
    });

    for (const link of links()) {
      stream.write(link);
    }

    stream.end();

    return streamToPromise(stream).then(String);
  })();

  return xml.then((body) => {
    return new Response(body, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  });
}
