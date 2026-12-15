export type SearchRow = {
  query: string;
  page: string;
  clicks: number;
  impressions: number;
  position: number;
};

export type QueryStats = {
  query: string;
  clicks: number;
  impressions: number;
  /** Average position, weighted by impressions like Search Console's own total. */
  position: number;
  /** The page that earned most of the query's impressions. */
  page: string;
};

export type KeywordMetrics = {
  keyword: string;
  volume: number | null;
  difficulty: number | null;
  intent: string | null;
};

export type Post = { slug: string; title: string };

export type Candidate = {
  keyword: string;
  /** Write a new post, or improve the post that already targets this search. */
  action: "new-post" | "refresh";
  /** Where the demand was seen: our own Search Console data, or DataForSEO keyword ideas. */
  source: "search-console" | "keyword-ideas";
  clicks: number | null;
  impressions: number | null;
  position: number | null;
  page: string | null;
  volume: number | null;
  difficulty: number | null;
  intent: string | null;
  coveredBy: string | null;
  score: number;
};

const stopWords = new Set([
  "a",
  "an",
  "and",
  "are",
  "best",
  "can",
  "do",
  "does",
  "for",
  "how",
  "i",
  "in",
  "is",
  "it",
  "my",
  "of",
  "on",
  "or",
  "the",
  "to",
  "vs",
  "what",
  "when",
  "with",
  "you",
  "your",
]);

export function tokens(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => {
      return word.length > 1 && !stopWords.has(word);
    })
    .map((word) => {
      // Plurals are the only variation worth folding: "posts" and "post" are one search.
      return word.length > 3 && word.endsWith("s") && !word.endsWith("ss")
        ? word.slice(0, -1)
        : word;
    });

  return new Set(words);
}

export function aggregateQueries(rows: SearchRow[]): QueryStats[] {
  const byQuery = new Map<
    string,
    { clicks: number; impressions: number; weighted: number; pages: Map<string, number> }
  >();

  for (const row of rows) {
    const stats = byQuery.get(row.query) ?? {
      clicks: 0,
      impressions: 0,
      weighted: 0,
      pages: new Map<string, number>(),
    };

    stats.clicks += row.clicks;
    stats.impressions += row.impressions;
    stats.weighted += row.position * row.impressions;
    stats.pages.set(row.page, (stats.pages.get(row.page) ?? 0) + row.impressions);
    byQuery.set(row.query, stats);
  }

  return [...byQuery].map(([query, stats]) => {
    const [page] = [...stats.pages].toSorted((a, b) => {
      return b[1] - a[1];
    })[0];

    return {
      query,
      clicks: stats.clicks,
      impressions: stats.impressions,
      position: stats.impressions ? stats.weighted / stats.impressions : 0,
      page,
    };
  });
}

/** The post a search is already about: the blog page that ranks for it, or a post whose title says the same. */
export function coveringPost(keyword: string, page: string | null, posts: Post[]): string | null {
  const ranking = page?.match(/\/blog\/([^/?#]+)/)?.[1];

  if (
    ranking &&
    posts.some((post) => {
      return post.slug === ranking;
    })
  ) {
    return ranking;
  }

  const wanted = tokens(keyword);

  if (!wanted.size) {
    return null;
  }

  for (const post of posts) {
    const have = tokens(`${post.title} ${post.slug.replaceAll("-", " ")}`);

    const shared = [...wanted].filter((word) => {
      return have.has(word);
    }).length;

    if (shared / wanted.size >= 0.75) {
      return post.slug;
    }
  }

  return null;
}

// Page one's top spots already earn their clicks, and past page three nothing a single post
// does will move the needle. Positions 8 to 20 are where new or better content pays off first.
export function positionWeight(position: number): number {
  if (position <= 3) {
    return 0.2;
  }

  if (position <= 7) {
    return 0.6;
  }

  if (position <= 20) {
    return 1;
  }

  if (position <= 40) {
    return 0.5;
  }

  return 0.2;
}

function ease(difficulty: number | null): number {
  return difficulty == null ? 1 : Math.max(0.1, (100 - difficulty) / 100);
}

export type RankOptions = {
  queries: QueryStats[];
  ideas: KeywordMetrics[];
  metrics: Map<string, KeywordMetrics>;
  posts: Post[];
  /** Searches containing any of these, such as the brand name, are left out. */
  exclude: string[];
  minImpressions: number;
};

export function rankCandidates(options: RankOptions): Candidate[] {
  const excluded = (keyword: string) => {
    const lower = keyword.toLowerCase();

    return options.exclude.some((term) => {
      return lower.includes(term.toLowerCase());
    });
  };

  const seen = new Set<string>();
  const candidates: Candidate[] = [];

  for (const query of options.queries) {
    if (query.impressions < options.minImpressions || excluded(query.query)) {
      continue;
    }

    const metrics = options.metrics.get(query.query.toLowerCase());
    const coveredBy = coveringPost(query.query, query.page, options.posts);
    const demand = query.impressions + (metrics?.volume ?? 0);

    seen.add(query.query.toLowerCase());
    candidates.push({
      keyword: query.query,
      action: coveredBy ? "refresh" : "new-post",
      source: "search-console",
      clicks: query.clicks,
      impressions: query.impressions,
      position: Math.round(query.position * 10) / 10,
      page: query.page,
      volume: metrics?.volume ?? null,
      difficulty: metrics?.difficulty ?? null,
      intent: metrics?.intent ?? null,
      coveredBy,
      score: Math.round(
        demand * positionWeight(query.position) * ease(metrics?.difficulty ?? null),
      ),
    });
  }

  for (const idea of options.ideas) {
    const key = idea.keyword.toLowerCase();

    if (seen.has(key) || excluded(idea.keyword) || !idea.volume) {
      continue;
    }

    const coveredBy = coveringPost(idea.keyword, null, options.posts);

    if (coveredBy) {
      continue;
    }

    seen.add(key);
    candidates.push({
      keyword: idea.keyword,
      action: "new-post",
      source: "keyword-ideas",
      clicks: null,
      impressions: null,
      position: null,
      page: null,
      volume: idea.volume,
      difficulty: idea.difficulty,
      intent: idea.intent,
      coveredBy: null,
      // Google has not shown us for these yet, so they rank behind searches we already appear in.
      score: Math.round(idea.volume * 0.5 * ease(idea.difficulty)),
    });
  }

  return candidates.toSorted((a, b) => {
    return b.score - a.score;
  });
}
