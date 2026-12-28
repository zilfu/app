import type { Question } from "~/components/ui/faq";
import { siteOrigin } from "~/lib/meta";
import { pageMeta, softwareSchema } from "~/lib/page-meta";

/** The tags of a comparison page, with the dates that show how fresh its prices are. */
export function compareMeta({
  title,
  description,
  path,
  name,
  published,
  modified,
  faq,
}: {
  title: string;
  description: string;
  path: string;
  /** Such as "Buffer alternative". */
  name: string;
  published: string;
  modified: string;
  faq: readonly Question[];
}) {
  const url = `${siteOrigin}${path}`;

  return pageMeta({
    title,
    description,
    path,
    faq,
    crumbs: [
      { name: "Comparisons", path: "/vs" },
      { name, path },
    ],
    schema: [
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "WebPage",
          "@id": `${url}#webpage`,
          url,
          name,
          isPartOf: { "@id": `${siteOrigin}/#website` },
          about: { "@id": `${siteOrigin}/#software` },
          datePublished: `${published}T00:00:00Z`,
          dateModified: `${modified}T00:00:00Z`,
          publisher: { "@id": `${siteOrigin}/#organization` },
        },
      },
      softwareSchema,
    ],
  });
}
