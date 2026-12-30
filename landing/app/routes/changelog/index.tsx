import { Rss } from "lucide-react";
import { CopyMarkdownButton } from "~/components/copy-markdown-button";
import { FinalCta } from "~/components/final-cta";
import { buttonClass } from "~/components/ui/button";
import { Heading } from "~/components/ui/section";
import type { PageHandle } from "~/layouts/app-layout";
import { changelogDescription, maintenanceNote, releaseUrl } from "~/lib/changelog";
import { getChangelog } from "~/lib/changelog.server";
import { createMeta, siteOrigin } from "~/lib/meta";
import type { Route } from "./+types/index";

export const handle: PageHandle = { tone: "azure" };

export function loader() {
  return { releases: getChangelog() };
}

export const meta: Route.MetaFunction = ({ loaderData }) => {
  return [
    ...createMeta({
      title: "Changelog | Zilfu",
      description: changelogDescription,
      path: "/changelog",
    }),
    {
      tagName: "link",
      rel: "alternate",
      type: "application/atom+xml",
      title: "Zilfu changelog",
      href: `${siteOrigin}/changelog.xml`,
    },
    {
      tagName: "link",
      rel: "alternate",
      type: "text/markdown",
      title: "The changelog as Markdown, for AI agents",
      href: `${siteOrigin}/changelog.md`,
    },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Changelog | Zilfu",
        url: `${siteOrigin}/changelog`,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: (loaderData?.releases ?? []).map(({ version }, index) => {
            return {
              "@type": "ListItem",
              position: index + 1,
              name: `Zilfu ${version}`,
              url: releaseUrl(version),
            };
          }),
        },
      },
    },
  ];
};

function dateLabel(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function Page({ loaderData }: Route.ComponentProps) {
  const { releases } = loaderData;

  return (
    <>
      <main id="main-content" className="mx-auto w-full max-w-[76rem] px-4 pt-16 sm:px-8 sm:pt-24">
        <Heading
          as="h1"
          title="What's new in Zilfu."
          rest="It got better again."
          lead="Every feature and every fix, newest first. You already have all of them: nothing here costs extra."
        />
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="/changelog.xml" className={buttonClass("line", "sm")}>
            <Rss aria-hidden />
            Subscribe to the feed
          </a>
          <CopyMarkdownButton href="/changelog.md" />
          <a href="/changelog.md" className={buttonClass("line", "sm")}>
            View as Markdown
          </a>
        </div>
        <div className="mt-16">
          {releases.map(({ version, date, sections }) => {
            return (
              <article
                key={version}
                id={`v${version}`}
                aria-labelledby={`v${version}-title`}
                className="grid scroll-mt-24 gap-x-14 gap-y-5 border-t border-line py-10 lg:grid-cols-[15rem_minmax(0,46rem)]"
              >
                <header className="lg:sticky lg:top-28 lg:self-start">
                  <h2 id={`v${version}-title`} className="text-[1.75rem] heading">
                    <a className="transition-colors hover:text-azure" href={`#v${version}`}>
                      {version}
                    </a>
                  </h2>
                  <time className="mt-1 block text-slate" dateTime={date}>
                    {dateLabel(date)}
                  </time>
                </header>
                <div className="grid gap-7 text-[1.0625rem] leading-relaxed">
                  {sections.map(({ title, items }) => {
                    return (
                      <section key={title}>
                        <h3 className="font-medium tight">{title}</h3>
                        <ul className="mt-2.5 grid list-disc gap-2 pl-5 text-pretty wrap-anywhere text-slate marker:text-azure">
                          {items.map((item) => {
                            return <li key={item}>{item}</li>;
                          })}
                        </ul>
                      </section>
                    );
                  })}
                  {sections.length === 0 && <p className="text-slate">{maintenanceNote}</p>}
                </div>
              </article>
            );
          })}
          {releases.length === 0 && <p className="text-slate">No releases yet.</p>}
        </div>
      </main>
      <FinalCta
        title="This is what it does today."
        rest="Next week it does more."
        lead="Every plan gets every new feature on the day it ships. Try all of it for 7 days, no card."
      />
    </>
  );
}
