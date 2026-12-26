import { describe, expect, it } from "vitest";
import { getBlogSitemapEntries } from "~/lib/blog.server";
import routes from "~/routes";
import { redirects } from "~/routes/redirect";
import { loader } from "~/routes/sitemap";

async function entries() {
  const xml = await (await loader()).text();

  return new Map(
    [...xml.matchAll(/<loc>https:\/\/zilfu\.app([^<]*)<\/loc><lastmod>([\d-]{10})/g)].map(
      ([, path, lastmod]) => {
        return [path, lastmod];
      },
    ),
  );
}

describe("sitemap", () => {
  it("dates the blog by its newest article", async () => {
    const dates = getBlogSitemapEntries().map(({ updatedAt }) => {
      return updatedAt;
    });

    expect((await entries()).get("/blog")).toBe(dates.toSorted().at(-1));
  });

  it("lists every page once, without the redirects", async () => {
    const paths = [...(await entries()).keys()];

    const pages = routes
      .flatMap((route) => {
        return route.children ?? [];
      })
      .flatMap(({ path }) => {
        return path && !path.includes(":") ? [`/${path}`] : [];
      });

    expect(paths).toEqual(expect.arrayContaining(pages));

    expect(
      paths.filter((path) => {
        return path in redirects;
      }),
    ).toEqual([]);
  });
});
