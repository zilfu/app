import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { FinalCta } from "~/components/final-cta";
import { Heading, Section } from "~/components/ui/section";
import { comparisons } from "~/data/comparisons";
import type { PageHandle } from "~/layouts/app-layout";
import { siteOrigin } from "~/lib/meta";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "dusk" };

export function meta() {
  const url = `${siteOrigin}/vs`;

  return pageMeta({
    title: "Social media scheduler comparisons: Zilfu vs 17 tools",
    description:
      "Zilfu vs Hootsuite, Buffer, Later, Metricool and 13 more schedulers. What each one meters (seats, accounts, workspaces) and where each wins.",
    path: "/vs",
    crumbs: [{ name: "Comparisons", path: "/vs" }],
    schema: [
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${url}#webpage`,
          url,
          name: "Zilfu comparisons",
          isPartOf: { "@id": `${siteOrigin}/#website` },
          about: { "@id": `${siteOrigin}/#software` },
          publisher: { "@id": `${siteOrigin}/#organization` },
          mainEntity: { "@id": `${url}#comparisons` },
        },
      },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "ItemList",
          "@id": `${url}#comparisons`,
          name: "Zilfu social media scheduler comparisons",
          numberOfItems: comparisons.length,
          itemListOrder: "https://schema.org/ItemListUnordered",
          itemListElement: comparisons.map((comparison, index) => {
            return {
              "@type": "ListItem",
              position: index + 1,
              name: `Zilfu vs ${comparison.name}`,
              url: `${siteOrigin}${comparison.path}`,
            };
          }),
        },
      },
    ],
  });
}

const meters = [
  {
    title: "They count people.",
    rivals: "Hootsuite, Sprout Social, Agorapulse",
    body: "The freelancer you hired for a month and the client who only wants to look both cost you a seat.",
    look: "bg-ink text-white",
  },
  {
    title: "They count sets.",
    rivals: "Later, Planoly, Pallyy",
    body: "One profile per network, so a second Instagram means a second charge.",
    look: "bg-air",
  },
  {
    title: "They count clients.",
    rivals: "Planable",
    body: "Every workspace is billed, and a workspace is exactly how you keep one client away from the next.",
    look: "bg-mist",
  },
];

export default function Page() {
  return (
    <>
      <main id="main-content">
        <section className="px-5 pt-16 pb-4 sm:pt-24">
          <Heading
            as="h1"
            center
            title="What are you paying for now?"
            rest="Find it below. See what you'd keep."
            lead="17 schedulers next to Zilfu, with real bills for the same team. Where the other one is better, its page says so."
          />
        </section>

        <Section label="Comparisons" className="pt-8 sm:pt-10">
          <ul className="border-t border-line">
            {comparisons.map((comparison) => {
              return (
                <li key={comparison.path} className="border-b border-line">
                  <Link
                    to={comparison.path}
                    className="group -mx-4 grid gap-2 rounded-2xl px-4 py-6 transition-colors hover:bg-mist lg:grid-cols-[18rem_1fr_2rem] lg:items-center lg:gap-8"
                  >
                    <h2 className="text-[1.75rem] heading">
                      <span className="sr-only">Zilfu vs </span>
                      {comparison.name}
                    </h2>
                    <p className="max-w-2xl leading-relaxed text-pretty text-slate">
                      {comparison.blurb}
                    </p>
                    <ArrowRight
                      className="hidden size-5 text-azure transition-transform group-hover:translate-x-1 motion-reduce:transition-none lg:block"
                      aria-hidden
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section>
          <Heading
            title="Three ways a cheap plan gets expensive."
            rest="We use none of them."
            lead="One flat plan holds several accounts per network, unlimited teammates, workspaces and approvals, from $19 a month. Between plans only the number of accounts changes."
          />
          <ul className="mt-10 grid gap-3 lg:grid-cols-3">
            {meters.map((meter) => {
              return (
                <li
                  key={meter.title}
                  className={`flex flex-col rounded-3xl p-7 sm:p-8 ${meter.look}`}
                >
                  <h3 className="text-[1.75rem] heading">{meter.title}</h3>
                  <p className="mt-4 leading-relaxed text-pretty opacity-85">{meter.body}</p>
                  <p className="mt-auto pt-10 text-sm opacity-75">{meter.rivals}</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-8 max-w-3xl leading-relaxed text-pretty text-slate">
            How we write these: we take prices and limits from the other tool's own pricing page,
            and each comparison says when its prices were taken. Prices move, so check the current
            one before you switch. If you spot something stale,{" "}
            <a
              href="mailto:info@zilfu.app"
              className="font-medium text-azure underline-offset-4 hover:underline"
            >
              tell us
            </a>
            . Not leaving anything in particular? Read about{" "}
            <Link
              to="/for/agencies"
              className="font-medium text-azure underline-offset-4 hover:underline"
            >
              Zilfu for agencies
            </Link>{" "}
            or{" "}
            <Link
              to="/for/business"
              className="font-medium text-azure underline-offset-4 hover:underline"
            >
              Zilfu for businesses
            </Link>
            .
          </p>
        </Section>
      </main>
      <FinalCta
        title="The next invoice is optional."
        rest=""
        lead="Try Zilfu for 7 days before your current tool renews. We don't ask for a card."
      />
    </>
  );
}
