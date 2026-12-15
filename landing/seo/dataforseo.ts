import type { KeywordMetrics } from "./opportunities.ts";

export type DataForSeoOptions = {
  login: string;
  password: string;
  locationCode: number;
  languageCode: string;
};

type Item = {
  keyword: string;
  keyword_info?: { search_volume?: number | null } | null;
  keyword_properties?: { keyword_difficulty?: number | null } | null;
  search_intent_info?: { main_intent?: string | null } | null;
};

type Response = {
  status_code: number;
  status_message: string;
  tasks?: {
    status_code: number;
    status_message: string;
    result?: { items?: Item[] | null }[] | null;
  }[];
};

export function toMetrics(item: Item): KeywordMetrics {
  return {
    keyword: item.keyword,
    volume: item.keyword_info?.search_volume ?? null,
    difficulty: item.keyword_properties?.keyword_difficulty ?? null,
    intent: item.search_intent_info?.main_intent ?? null,
  };
}

export function itemsOf(body: Response): Item[] {
  const task = body.tasks?.[0];

  // DataForSEO answers 200 for most failures and reports them in its own status codes.
  if (body.status_code !== 20000 || !task || task.status_code !== 20000) {
    throw new Error(`DataForSEO failed: ${task?.status_message ?? body.status_message}`);
  }

  return task.result?.[0]?.items ?? [];
}

async function call(path: string, task: object, options: DataForSeoOptions): Promise<Item[]> {
  const response = await fetch(`https://api.dataforseo.com/v3/${path}`, {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${options.login}:${options.password}`).toString("base64")}`,
      "content-type": "application/json",
    },
    body: JSON.stringify([
      { location_code: options.locationCode, language_code: options.languageCode, ...task },
    ]),
  });

  if (!response.ok) {
    throw new Error(`DataForSEO failed: ${response.status} ${await response.text()}`);
  }

  return itemsOf((await response.json()) as Response);
}

/** Search volume, difficulty and intent for searches we already know about. */
export async function keywordOverview(
  keywords: string[],
  options: DataForSeoOptions,
): Promise<KeywordMetrics[]> {
  const metrics: KeywordMetrics[] = [];

  // The endpoint takes up to 700 keywords per request.
  for (let start = 0; start < keywords.length; start += 700) {
    const items = await call(
      "dataforseo_labs/google/keyword_overview/live",
      { keywords: keywords.slice(start, start + 700) },
      options,
    );

    metrics.push(...items.map(toMetrics));
  }

  return metrics;
}

/** Related searches people make that Google has not shown us for yet. */
export async function keywordIdeas(
  seeds: string[],
  options: DataForSeoOptions & { minVolume: number; limit: number },
): Promise<KeywordMetrics[]> {
  if (!seeds.length) {
    return [];
  }

  const items = await call(
    "dataforseo_labs/google/keyword_ideas/live",
    {
      keywords: seeds.slice(0, 200),
      limit: options.limit,
      filters: ["keyword_info.search_volume", ">=", options.minVolume],
      order_by: ["keyword_info.search_volume,desc"],
    },
    options,
  );

  return items.map(toMetrics);
}
