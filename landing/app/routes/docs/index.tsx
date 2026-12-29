import { CalendarCheck, Code, Sparkles } from "lucide-react";
import { DocsSidebar } from "~/components/docs-nav";
import { Heading } from "~/components/ui/section";
import type { PageHandle } from "~/layouts/app-layout";
import { getDocsNavigation } from "~/lib/docs.server";
import { openGraphImage } from "~/lib/meta";
import type { Route } from "./+types/index";

export const handle: PageHandle = { hour: "noon" };

export function loader() {
  return { docsSections: getDocsNavigation() };
}

export const meta: Route.MetaFunction = ({ loaderData }) => {
  return [
    {
      title: "Zilfu Docs: Guides, API Reference, and MCP",
    },
    {
      name: "description",
      content:
        "Everything you need to schedule with Zilfu: getting-started guides, the REST API reference, the CLI, and the MCP server for AI assistants.",
    },
    {
      tagName: "link",
      rel: "canonical",
      href: "https://zilfu.app/docs",
    },
    {
      tagName: "link",
      rel: "alternate",
      type: "text/plain",
      title: "Every guide in one file, for AI agents",
      href: "https://zilfu.app/llms-full.txt",
    },
    {
      property: "og:title",
      content: "Zilfu Docs: Guides, API Reference, and MCP",
    },
    { property: "og:image", content: openGraphImage("/docs") },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: openGraphImage("/docs") },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Zilfu", item: "https://zilfu.app/" },
          { "@type": "ListItem", position: 2, name: "Docs", item: "https://zilfu.app/docs" },
        ],
      },
    },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Zilfu Docs",
        description: "Guides, API reference, and MCP documentation for Zilfu.",
        inLanguage: "en",
        mainEntity: {
          "@type": "ItemList",
          itemListElement: (loaderData?.docsSections ?? [])
            .flatMap((section) => {
              return section.pages;
            })
            .map((page, index) => {
              return {
                "@type": "ListItem",
                position: index + 1,
                name: page.title,
                url: `https://zilfu.app/docs/${page.slug}`,
              };
            }),
        },
      },
    },
  ];
};

const reference = [
  {
    href: "/docs/api",
    title: "API reference",
    description: "Every endpoint with parameters, response shapes, and a request runner.",
  },
  {
    href: "/docs/api.json",
    title: "OpenAPI document",
    description: "The raw specification the reference and the TypeScript SDK are built from.",
  },
];

// The pages that most people come for.
const starts = [
  {
    href: "/docs/getting-started",
    title: "Post your first post",
    description: "Connect an account, write it, pick a time.",
    Icon: CalendarCheck,
  },
  {
    href: "/docs/mcp-connecting",
    title: "Connect Claude or ChatGPT",
    description: "Then ask it to plan the week for you.",
    Icon: Sparkles,
  },
  {
    href: "/docs/api-quickstart",
    title: "Publish from your code",
    description: "One token, one request, one post.",
    Icon: Code,
  },
];

function PageList({ title, pages }: { title: string; pages: typeof reference }) {
  return (
    <section className="mt-14">
      <h2 className="text-[1.75rem] heading">{title}</h2>
      <ul className="mt-4 grid gap-x-10 border-t border-line sm:grid-cols-2">
        {pages.map((page) => {
          return (
            <li key={page.href} className="border-b border-line">
              <a href={page.href} className="group block h-full py-5">
                <span className="text-lg leading-snug font-medium tight transition-colors group-hover:text-azure">
                  {page.title}
                </span>
                <span className="mt-1 block leading-relaxed text-pretty text-slate">
                  {page.description}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function Page({ loaderData }: Route.ComponentProps) {
  const { docsSections } = loaderData;

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-[80rem] grid-cols-1 items-start gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14 lg:py-14"
    >
      <DocsSidebar sections={docsSections} current="" currentTitle="Overview" />
      <article className="min-w-0">
        <Heading
          as="h1"
          title="Zilfu docs."
          rest="Short pages, plain words."
          lead="How to schedule and publish, the REST API, and the MCP server that lets an AI assistant post for you."
        />
        <ul className="mt-10 grid gap-3 md:grid-cols-3">
          {starts.map(({ href, title, description, Icon }) => {
            return (
              <li key={href}>
                <a
                  href={href}
                  className="flex h-full flex-col rounded-3xl bg-mist p-6 transition-colors hover:bg-frost"
                >
                  <Icon className="size-6 text-azure" aria-hidden />
                  <span className="mt-8 text-lg leading-snug font-medium tight">{title}</span>
                  <span className="mt-1 leading-relaxed text-pretty text-slate">{description}</span>
                </a>
              </li>
            );
          })}
        </ul>
        {docsSections.map((section) => {
          return <PageList key={section.title} title={section.title} pages={section.pages} />;
        })}
        <PageList title="Reference" pages={reference} />
      </article>
    </main>
  );
}
