import { FinalCta } from "~/components/final-cta";
import { ToolGrid } from "~/components/tools/tool-page";
import { Heading, Section } from "~/components/ui/section";
import { tools } from "~/data/tools";
import type { PageHandle } from "~/layouts/app-layout";
import { siteOrigin } from "~/lib/meta";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "day" };

const pageTitle = "Free Social Media Tools: Counters, Calculators & Generators | Zilfu";

const description =
  "Free tools for social media managers: character counter, Instagram font and line break generators, engagement rate calculator, hashtag counter, thread splitter, UTM builder, image resizer, Instagram grid maker, and the 2026 image size cheat sheet. No signup required.";

export function meta() {
  const url = `${siteOrigin}/tools`;

  return pageMeta({
    title: pageTitle,
    description,
    path: "/tools",
    crumbs: [{ name: "Free tools", path: "/tools" }],
    schema: [
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: pageTitle,
          url,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: tools.map((tool, index) => {
              return {
                "@type": "ListItem",
                position: index + 1,
                name: tool.name,
                url: `${url}/${tool.slug}`,
              };
            }),
          },
        },
      },
    ],
  });
}

const slugs = tools.map((tool) => {
  return tool.slug;
});

export default function Page() {
  return (
    <>
      <main id="main-content">
        <section className="px-5 pt-16 sm:px-8 sm:pt-24">
          <Heading
            as="h1"
            center
            title="Ten free social media tools."
            rest="No account. No catch."
            lead="We built them for ourselves and left the door open. They run in your browser, so your text and your pictures stay with you."
          />
        </section>
        <Section label="Tools" className="pt-10 sm:pt-14">
          <ToolGrid slugs={slugs} as="h2" />
        </Section>
      </main>
      <FinalCta
        title="These save you a minute."
        rest="Zilfu saves you the week."
        lead="Write it once, pick the days, and it posts itself to eight networks. Seven days free, no card."
      />
    </>
  );
}
