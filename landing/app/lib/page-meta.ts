import type { MetaDescriptor } from "react-router";
import { plans } from "~/data/plans";
import { openGraphImage, repositoryUrl, siteOrigin } from "~/lib/meta";

type Question = { question: string; answer: string };

function faqSchema(faq: readonly Question[]): MetaDescriptor {
  return {
    "script:ld+json": {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map((item) => {
        return {
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        };
      }),
    },
  };
}

export const softwareSchema: MetaDescriptor = {
  "script:ld+json": {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${siteOrigin}/#software`,
    name: "Zilfu",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: `${siteOrigin}/`,
    license: "https://www.gnu.org/licenses/agpl-3.0.html",
    sameAs: [repositoryUrl],
    description:
      "Open source. Plan, schedule, and publish social posts across every major network. Every plan includes unlimited posts, team members, and built-in approvals at one flat price, starting at $19/month.",
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "USD",
      lowPrice: String(plans[0].price),
      highPrice: String(plans[plans.length - 1].price),
      offerCount: plans.length,
      offers: plans.map((plan) => {
        return {
          "@type": "Offer",
          name: plan.name,
          price: String(plan.price),
          priceCurrency: "USD",
          category: "subscription",
          url: `${siteOrigin}/pricing`,
        };
      }),
    },
  },
};

/** The tags of a marketing page. `crumbs` are the pages between the home page and this one, with
 *  this one last. */
export function pageMeta({
  title,
  description,
  path,
  crumbs = [],
  faq,
  schema = [],
}: {
  title: string;
  description: string;
  path: string;
  crumbs?: { name: string; path: string }[];
  faq?: readonly Question[];
  schema?: MetaDescriptor[];
}): MetaDescriptor[] {
  const url = `${siteOrigin}${path}`;
  const image = openGraphImage(path);

  return [
    { title },
    { name: "description", content: description },
    { name: "robots", content: "index,follow" },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "Zilfu" },
    { property: "og:image", content: image },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    ...schema,
    ...(crumbs.length > 0
      ? [
          {
            "script:ld+json": {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [{ name: "Zilfu", path: "/" }, ...crumbs].map((crumb, index) => {
                return {
                  "@type": "ListItem",
                  position: index + 1,
                  name: crumb.name,
                  item: `${siteOrigin}${crumb.path}`,
                };
              }),
            },
          },
        ]
      : []),
    ...(faq ? [faqSchema(faq)] : []),
  ];
}
