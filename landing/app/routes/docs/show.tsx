import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { redirect } from "react-router";
import { CopyMarkdownButton } from "~/components/copy-markdown-button";
import { DocsSidebar, DocsToc } from "~/components/docs-nav";
import { MarkdownContent } from "~/components/markdown-content";
import { buttonClass } from "~/components/ui/button";
import type { PageHandle } from "~/layouts/app-layout";
import { getDocsPage } from "~/lib/docs.server";
import { openGraphImage } from "~/lib/meta";
import type { Route } from "./+types/show";

export const handle: PageHandle = { hour: "noon" };

export function loader({ params, request }: Route.LoaderArgs) {
  const page = getDocsPage(params.slug);

  // Coding agents ask for Markdown, and browsers never do.
  if (request.headers.get("Accept")?.includes("text/markdown")) {
    throw redirect(`/docs/${params.slug}.md`, { headers: { Vary: "Accept" } });
  }

  return page;
}

export function headers() {
  return { Vary: "Accept" };
}

export const meta: Route.MetaFunction = ({ loaderData }) => {
  if (!loaderData) {
    return [{ title: "Zilfu Docs" }];
  }

  const { doc } = loaderData;
  const url = `https://zilfu.app/docs/${doc.slug}`;

  return [
    { title: `${doc.title} | Zilfu Docs` },
    { name: "description", content: doc.description },
    { tagName: "link", rel: "canonical", href: url },
    { tagName: "link", rel: "alternate", type: "text/markdown", href: `${url}.md` },
    { property: "og:title", content: `${doc.title} | Zilfu Docs` },
    { property: "og:description", content: doc.description },
    { property: "og:image", content: openGraphImage(`/docs/${doc.slug}`) },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: openGraphImage(`/docs/${doc.slug}`) },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: doc.title,
        description: doc.description,
        dateModified: doc.updatedAt,
        inLanguage: "en",
        mainEntityOfPage: url,
      },
    },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Zilfu", item: "https://zilfu.app/" },
          { "@type": "ListItem", position: 2, name: "Docs", item: "https://zilfu.app/docs" },
          { "@type": "ListItem", position: 3, name: doc.title, item: url },
        ],
      },
    },
  ];
};

export default function Page({ loaderData }: Route.ComponentProps) {
  const { doc, docsSections, previous, next } = loaderData;

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-[80rem] grid-cols-1 items-start gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14 lg:py-14 xl:grid-cols-[14rem_minmax(0,1fr)_13rem] xl:gap-12"
    >
      <DocsSidebar sections={docsSections} current={doc.slug} currentTitle={doc.title} />
      <article className="min-w-0">
        <header className="mb-10 border-b border-line pb-9">
          <nav className="flex items-center gap-1.5 text-slate" aria-label="Breadcrumb">
            <a href="/docs" className="font-medium tight text-azure">
              Docs
            </a>
            <ChevronRight className="size-4 shrink-0 text-haze" aria-hidden />
            <span>{doc.section}</span>
          </nav>
          <h1 className="mt-4 text-[2.3rem] display wrap-anywhere sm:text-5xl">{doc.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-pretty text-slate sm:text-xl sm:leading-relaxed">
            {doc.description}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-3">
            <CopyMarkdownButton href={`/docs/${doc.slug}.md`} />
            <a href={`/docs/${doc.slug}.md`} className={buttonClass("line", "sm")}>
              View as Markdown
            </a>
            <p className="text-[0.9375rem] text-slate sm:ml-1">
              Updated <time dateTime={doc.updatedAt}>{doc.updatedLabel}</time>
            </p>
          </div>
        </header>
        <MarkdownContent html={doc.html} />
        {(previous || next) && (
          <nav className="mt-16 grid gap-3 sm:grid-cols-2" aria-label="Documentation pages">
            {previous && (
              <a
                className="flex items-center gap-4 rounded-3xl bg-mist px-5 py-4 transition-colors hover:bg-frost"
                href={previous.href}
                rel="prev"
              >
                <ArrowLeft className="size-5 shrink-0 text-azure" aria-hidden />
                <span>
                  <span className="block text-[0.9375rem] text-slate">Previous</span>
                  <span className="block leading-snug font-medium tight">{previous.title}</span>
                </span>
              </a>
            )}
            {next && (
              <a
                className="flex items-center justify-end gap-4 rounded-3xl bg-mist px-5 py-4 text-right transition-colors hover:bg-frost sm:only:col-start-2"
                href={next.href}
                rel="next"
              >
                <span>
                  <span className="block text-[0.9375rem] text-slate">Next</span>
                  <span className="block leading-snug font-medium tight">{next.title}</span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-azure" aria-hidden />
              </a>
            )}
          </nav>
        )}
      </article>
      <DocsToc toc={doc.toc} />
    </main>
  );
}
