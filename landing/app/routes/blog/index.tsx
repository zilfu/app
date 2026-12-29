import { ArticleRow, LeadArticle } from "~/components/article-card";
import { FinalCta } from "~/components/final-cta";
import { Heading, Section } from "~/components/ui/section";
import type { PageHandle } from "~/layouts/app-layout";
import { getBlogArticles } from "~/lib/blog.server";
import { createMeta } from "~/lib/meta";
import type { Route } from "./+types/index";

export const handle: PageHandle = { tone: "cobalt" };

export function loader() {
  return { articles: getBlogArticles() };
}

export const meta: Route.MetaFunction = ({ loaderData }) => {
  return [
    ...createMeta({
      title: "Social Media Playbooks, Guides & Comparisons | Zilfu",
      description:
        "When to post on every network, what each scheduler really costs, and how to fix the API errors that stop a post. From the team that builds Zilfu.",
      path: "/blog",
      image: "https://zilfu.app/images/og/blog.png",
    }),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Social Media Playbooks, Guides & Comparisons | Zilfu",
        url: "https://zilfu.app/blog",
        mainEntity: {
          "@type": "ItemList",
          itemListElement: (loaderData?.articles ?? []).map((article, index) => {
            return {
              "@type": "ListItem",
              position: index + 1,
              name: article.title,
              url: `https://zilfu.app/blog/${article.slug}`,
            };
          }),
        },
      },
    },
  ];
};

// The order of the sections. A category that isn't listed comes last.
const sections: Record<string, { title: string; rest: string }> = {
  Playbook: { title: "Playbooks.", rest: "When to post, and what to post first." },
  Comparison: { title: "Comparisons.", rest: "The bill, worked out before you pay it." },
  Guide: { title: "Guides.", rest: "How to do it, and what the error really means." },
};

export default function Page({ loaderData }: Route.ComponentProps) {
  const [lead, ...articles] = loaderData.articles;

  const categories = new Set([
    ...Object.keys(sections),
    ...articles.map((article) => {
      return article.category;
    }),
  ]);

  return (
    <>
      <main id="main-content">
        <section className="px-4 pt-16 pb-12 sm:px-8 sm:pt-24 sm:pb-16">
          <Heading
            as="h1"
            center
            title="Post better."
            rest="Guess less."
            lead="The real hour to post, the real price of each tool, and what the error really means. We read the studies and the API docs so you don't have to."
          />
        </section>
        {lead && (
          <div className="mx-auto w-full max-w-[76rem] px-4 sm:px-8">
            <LeadArticle article={lead} />
          </div>
        )}
        {[...categories].map((category) => {
          const inCategory = articles.filter((article) => {
            return article.category === category;
          });

          if (inCategory.length === 0) {
            return null;
          }

          const { title, rest } = sections[category] ?? { title: category, rest: "" };

          return (
            <Section key={category} label={category}>
              <div className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:gap-14">
                <Heading title={title} rest={rest} className="lg:sticky lg:top-28 lg:self-start" />
                <ul className="-mx-4 divide-y divide-line sm:-mx-6 lg:-mt-6">
                  {inCategory.map((article) => {
                    return (
                      <li key={article.slug}>
                        <ArticleRow article={article} />
                      </li>
                    );
                  })}
                </ul>
              </div>
            </Section>
          );
        })}
      </main>
      <FinalCta
        title="You know when to post."
        rest="Now don't be there for it."
        lead="Pick the hour once and Zilfu posts it to eight networks. Seven days free, no card."
      />
    </>
  );
}
