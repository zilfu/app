import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { ArticleCard } from "~/components/article-card";
import { DocsToc } from "~/components/docs-nav";
import { FinalCta } from "~/components/final-cta";
import { MarkdownContent } from "~/components/markdown-content";
import { TrialButton } from "~/components/ui/button";
import { Gradient } from "~/components/ui/gradient";
import type { PageHandle } from "~/layouts/app-layout";
import { getBlogPage } from "~/lib/blog.server";
import { createMeta, siteOrigin } from "~/lib/meta";
import type { Route } from "./+types/show";

export const handle: PageHandle = { tone: "cobalt" };

export function loader({ params }: Route.LoaderArgs) {
  return getBlogPage(params.slug);
}

export const meta: Route.MetaFunction = ({ loaderData }) => {
  if (!loaderData) {
    return [{ title: "Article not found | Zilfu" }, { name: "robots", content: "noindex" }];
  }

  const { article } = loaderData;
  const url = `${siteOrigin}/blog/${article.slug}`;

  return [
    ...createMeta({
      title: article.title,
      description: article.excerpt,
      path: `/blog/${article.slug}`,
      image: article.image,
      type: "article",
    }),
    { property: "article:published_time", content: `${article.publishedAt}T00:00:00Z` },
    ...(article.updatedAt
      ? [{ property: "article:modified_time", content: `${article.updatedAt}T00:00:00Z` }]
      : []),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: article.title,
        description: article.excerpt,
        image: article.image,
        datePublished: `${article.publishedAt}T00:00:00Z`,
        dateModified: `${article.updatedAt ?? article.publishedAt}T00:00:00Z`,
        articleSection: article.category,
        inLanguage: "en",
        author: {
          "@type": "Person",
          name: article.author.name,
          ...(article.author.url ? { url: article.author.url } : {}),
          ...(article.author.bio ? { description: article.author.bio } : {}),
        },
        publisher: { "@id": `${siteOrigin}/#organization` },
        isPartOf: { "@id": `${siteOrigin}/#website` },
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
      },
    },
    ...(article.faq.length
      ? [
          {
            "script:ld+json": {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: article.faq.map((item) => {
                return {
                  "@type": "Question",
                  name: item.question,
                  acceptedAnswer: { "@type": "Answer", text: item.text },
                };
              }),
            },
          },
        ]
      : []),
  ];
};

export default function Page({ loaderData }: Route.ComponentProps) {
  const { article, related } = loaderData;

  return (
    <>
      <main id="main-content" className="mx-auto w-full max-w-[76rem] px-4 pt-12 sm:px-8 sm:pt-16">
        <header className="max-w-4xl">
          <Link
            to="/blog"
            className="inline-flex min-h-11 items-center gap-1.5 font-medium tight text-azure"
          >
            <ArrowLeft className="size-4" aria-hidden /> All articles
          </Link>
          <h1 className="mt-4 text-[2.3rem] display wrap-anywhere sm:text-[3.4rem]">
            {article.title}
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-pretty text-slate sm:text-xl sm:leading-relaxed">
            {article.excerpt}
          </p>
          <p className="mt-6 flex flex-wrap gap-x-2 gap-y-1 text-slate">
            <span>
              <span className="font-medium text-ink">{article.author.name}</span>
              {article.author.title && `, ${article.author.title}`}
            </span>
            <span aria-hidden>·</span>
            {article.updatedAt && article.updatedAt !== article.publishedAt ? (
              <span>
                Updated <time dateTime={article.updatedAt}>{article.updatedLabel}</time>
              </span>
            ) : (
              <time dateTime={article.publishedAt}>{article.publishedLabel}</time>
            )}
            <span aria-hidden>·</span>
            <span>{article.readMinutes} min read</span>
          </p>
        </header>
        <div className="mt-12 grid grid-cols-1 items-start gap-16 border-t border-line pt-10 xl:grid-cols-[minmax(0,46rem)_minmax(0,1fr)] xl:gap-20">
          <article className="mx-auto w-full max-w-[46rem] min-w-0">
            <MarkdownContent html={article.html} />
            {article.faq.length > 0 && (
              <section className="mt-16" aria-labelledby="faq">
                <h2 id="faq" className="scroll-mt-28 text-[1.75rem] heading">
                  Frequently asked questions
                </h2>
                <div className="mt-6 grid gap-3">
                  {article.faq.map((item) => {
                    return (
                      <div key={item.question} className="rounded-3xl bg-mist px-6 py-5 sm:px-7">
                        <h3 className="text-lg leading-snug font-medium tight wrap-anywhere">
                          {item.question}
                        </h3>
                        <div className="[&_p:last-child]:mb-0">
                          <MarkdownContent html={item.html} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
            {article.funnel.length > 0 && (
              <aside className="mt-16" aria-labelledby="in-zilfu">
                <h2 id="in-zilfu" className="text-[1.75rem] heading">
                  Do it in Zilfu
                </h2>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {article.funnel.map((link) => {
                    return (
                      <li key={link.href}>
                        <Link
                          to={link.href}
                          className="flex h-full flex-col rounded-3xl p-6 ring-1 ring-line transition hover:bg-mist hover:ring-transparent"
                        >
                          <h3 className="text-lg leading-snug font-medium tight text-azure">
                            {link.anchor}
                          </h3>
                          <p className="mt-2 leading-relaxed text-pretty text-slate">
                            {link.blurb}
                          </p>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </aside>
            )}
          </article>
          <DocsToc toc={article.toc}>
            <div className="relative isolate shrink-0 overflow-hidden rounded-3xl p-6 text-white">
              <Gradient tone="navy" className="-z-10" />
              <div className="absolute inset-0 -z-10 bg-deep/55" />
              <p className="text-xl leading-snug font-medium tight">
                Write it once. Post it to eight networks.
              </p>
              <TrialButton look="white" size="sm" className="mt-5" />
              <p className="mt-3 text-[0.9375rem] text-white/95">No card. Nothing to cancel.</p>
            </div>
          </DocsToc>
        </div>
        {related.length > 0 && (
          <section className="pt-20 sm:pt-28" aria-labelledby="related-articles">
            <h2 id="related-articles" className="text-[2rem] heading sm:text-[2.9rem]">
              Keep reading
            </h2>
            <ul className="mt-8 grid gap-3 sm:gap-4 md:grid-cols-3">
              {related.map((sibling) => {
                return (
                  <li key={sibling.slug}>
                    <ArticleCard article={sibling} />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
      <div className="pt-12">
        <FinalCta />
      </div>
    </>
  );
}
