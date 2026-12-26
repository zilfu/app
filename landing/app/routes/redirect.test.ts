import { matchRoutes, type RouteObject } from "react-router";
import { describe, expect, it } from "vitest";
import { appOrigin } from "~/data/docs";
import { getBlogArticles } from "~/lib/blog.server";
import routes from "~/routes";
import { loader, redirects } from "~/routes/redirect";

const articles = new Set(
  getBlogArticles().map(({ slug }) => {
    return `/blog/${slug}`;
  }),
);

function routeFile(path: string) {
  const match = matchRoutes(routes as RouteObject[], path)?.at(-1);

  return (match?.route as { file?: string } | undefined)?.file;
}

function visit(path: string) {
  const request = new Request(`https://zilfu.app${path}`);

  return loader({ request } as Parameters<typeof loader>[0]);
}

describe("removed pages", () => {
  it.each(Object.entries(redirects))("sends %s to %s", (from, to) => {
    const response = visit(from);

    expect(response.status).toBe(301);
    expect(response.headers.get("Location")).toBe(to);

    // No article may exist at the old address.
    expect(routeFile(from)).toBe("routes/redirect.ts");
    expect(articles).not.toContain(from);

    if (to.startsWith(`${appOrigin}/`)) {
      return;
    }

    expect(routeFile(to)).toBeDefined();
    expect(routeFile(to)).not.toBe("routes/redirect.ts");

    if (to.startsWith("/blog/")) {
      expect(articles).toContain(to);
    }
  });

  it("keeps the query string and ignores a trailing slash", () => {
    const response = visit("/best-buffer-alternatives/?utm_source=newsletter");

    expect(response.headers.get("Location")).toBe(
      "/blog/best-buffer-alternatives?utm_source=newsletter",
    );
  });
});
