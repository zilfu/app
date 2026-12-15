import { describe, expect, it } from "vitest";
import {
  aggregateQueries,
  coveringPost,
  positionWeight,
  rankCandidates,
  tokens,
  type KeywordMetrics,
  type Post,
} from "./opportunities.ts";

const posts: Post[] = [
  { slug: "best-time-to-post-on-threads", title: "Best Time to Post on Threads 2026" },
  { slug: "social-media-scheduling-api", title: "Social Media Scheduling API Compared" },
];

describe("tokens", () => {
  it("drops filler words and folds plurals", () => {
    expect([...tokens("How to schedule posts on Threads")]).toEqual(["schedule", "post", "thread"]);
  });
});

describe("aggregateQueries", () => {
  it("sums each search across pages and keeps the page with most impressions", () => {
    const [stats] = aggregateQueries([
      {
        query: "threads scheduler",
        page: "https://example.com/",
        clicks: 1,
        impressions: 10,
        position: 4,
      },
      {
        query: "threads scheduler",
        page: "https://example.com/blog/a",
        clicks: 2,
        impressions: 30,
        position: 12,
      },
    ]);

    expect(stats).toEqual({
      query: "threads scheduler",
      clicks: 3,
      impressions: 40,
      position: 10,
      page: "https://example.com/blog/a",
    });
  });
});

describe("coveringPost", () => {
  it("uses the blog post that already ranks", () => {
    expect(
      coveringPost("anything", "https://example.com/blog/social-media-scheduling-api", posts),
    ).toBe("social-media-scheduling-api");
  });

  it("matches a post whose title says the same thing", () => {
    expect(coveringPost("best time to post threads", "https://example.com/", posts)).toBe(
      "best-time-to-post-on-threads",
    );
  });

  it("leaves new topics uncovered", () => {
    expect(coveringPost("linkedin carousel size", null, posts)).toBeNull();
  });
});

describe("positionWeight", () => {
  it("favors searches on the edge of page one", () => {
    expect(positionWeight(12)).toBeGreaterThan(positionWeight(2));
    expect(positionWeight(12)).toBeGreaterThan(positionWeight(60));
  });
});

function metric(keyword: string, volume: number, difficulty: number): KeywordMetrics {
  return { keyword, volume, difficulty, intent: "informational" };
}

describe("rankCandidates", () => {
  const ranked = rankCandidates({
    queries: [
      {
        query: "zilfu login",
        clicks: 50,
        impressions: 400,
        position: 1,
        page: "https://example.com/",
      },
      {
        query: "linkedin carousel size",
        clicks: 1,
        impressions: 300,
        position: 14,
        page: "https://example.com/",
      },
      {
        query: "best time to post on threads",
        clicks: 9,
        impressions: 200,
        position: 6,
        page: "https://example.com/blog/best-time-to-post-on-threads",
      },
      {
        query: "rare search",
        clicks: 0,
        impressions: 2,
        position: 30,
        page: "https://example.com/",
      },
    ],
    ideas: [metric("linkedin carousel size", 900, 20), metric("instagram reel length", 1000, 30)],
    metrics: new Map([["linkedin carousel size", metric("linkedin carousel size", 900, 20)]]),
    posts,
    exclude: ["zilfu"],
    minImpressions: 10,
  });

  it("leaves out brand searches and searches below the impression floor", () => {
    expect(
      ranked.map((candidate) => {
        return candidate.keyword;
      }),
    ).toEqual(["linkedin carousel size", "instagram reel length", "best time to post on threads"]);
  });

  it("marks searches an existing post owns as refreshes", () => {
    expect(ranked[2]).toMatchObject({
      action: "refresh",
      coveredBy: "best-time-to-post-on-threads",
    });
  });

  it("enriches our own searches with keyword data and keeps ideas behind them", () => {
    expect(ranked[0]).toMatchObject({
      action: "new-post",
      source: "search-console",
      volume: 900,
      difficulty: 20,
      score: Math.round((300 + 900) * 1 * 0.8),
    });
    expect(ranked[1]).toMatchObject({
      source: "keyword-ideas",
      score: Math.round(1000 * 0.5 * 0.7),
    });
  });
});
