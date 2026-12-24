import { Button } from "@zilfu/design/button";
import { cn } from "@zilfu/design/utils";
import {
  ArrowLeftRight,
  ArrowRight,
  ChartNoAxesColumn,
  Check,
  Code,
  Infinity as InfinityIcon,
  Link as LinkIcon,
  Plus,
  Scale,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { Link } from "react-router";
import { FinalCta } from "~/components/final-cta";
import { appUrl } from "~/data/docs";
import { openGraphImage, siteOrigin } from "~/lib/meta";

const pageTitle = "Mixpost Alternative — Approvals, Inbox and X from $19/mo | Zilfu";

const description =
  "Mixpost sells approvals, the inbox and most networks in its paid versions. Zilfu includes them from $19/mo with unlimited teammates, and gives you every feature for free on your own server.";

const url = `${siteOrigin}/vs/mixpost`;

const image = openGraphImage("/vs/mixpost");

// Mirrors Plan::accountLimit() and Plan::monthlyPriceCents() in app/.
const plans = [
  { name: "Pro", limit: 10, price: 19 },
  { name: "Business", limit: 100, price: 79 },
  { name: "Scale", limit: 300, price: 179 },
];

const faq = [
  {
    question: "Is Zilfu a good Mixpost alternative?",
    answer:
      "Yes, for teams. Zilfu includes approvals, unlimited people and an inbox for comments on every plan, from $19 a month. On Mixpost Cloud, teams and approvals start at $79 a month. Mixpost is the better choice if you need Bluesky, Mastodon, Google Business or Instagram Stories.",
  },
  {
    question: "How much does Mixpost cost?",
    answer:
      "As of December 2026, Mixpost Cloud costs $29 a month for 11 channels, $49 for 24, $79 for 48 and $149 for 180. On your own server, Mixpost Lite is free, Pro costs $299 once and Enterprise costs $1,199 once. Pro includes one year of updates, and each further year costs $299.",
  },
  {
    question: "Is Mixpost free and open source?",
    answer:
      "Mixpost Lite is. It's free under the AGPL-3.0 license, and posts to Facebook Pages, X, Mastodon, Bluesky and Pixelfed. Instagram, LinkedIn, TikTok, Pinterest, Threads, YouTube and Google Business need Mixpost Pro, which has a commercial license. Zilfu is AGPL-3.0 with every feature included.",
  },
  {
    question: "Can I post to X with Mixpost Cloud?",
    answer:
      "No. Mixpost's own FAQ says that X is only available on the self-hosted version. Zilfu posts to X on every hosted plan.",
  },
  {
    question: "Does Mixpost limit how many posts I can schedule?",
    answer:
      "On Mixpost Cloud, yes. You can have 100 posts in the queue on Spark, 500 on Momentum, 1,000 on Business and 5,000 on Agency. Zilfu has no limit on posts.",
  },
  {
    question: "What does Mixpost do that Zilfu doesn't?",
    answer:
      "It posts to Bluesky, Mastodon, Pixelfed and Google Business, and to YouTube on its hosted version. It publishes Instagram Stories, and it has an AI assistant that writes text and makes images. Its Enterprise version lets you sell the tool to your own customers. On Zilfu, you connect the AI assistant that you already use.",
  },
  {
    question: "What do I need to host each one myself?",
    answer:
      "Zilfu needs Docker and PostgreSQL, 2 GB of memory and a server with an Intel or AMD processor. It doesn't run on ARM yet. Mixpost needs PHP, MySQL or MariaDB, and Redis, and it also has a Docker setup. For both, you create your own developer app on each network.",
  },
];

export function meta() {
  return [
    { title: pageTitle },
    { name: "description", content: description },
    { name: "robots", content: "index,follow" },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: pageTitle },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "Zilfu" },
    { property: "og:image", content: image },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: pageTitle },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: "Mixpost alternative",
        isPartOf: { "@id": `${siteOrigin}/#website` },
        about: { "@id": `${siteOrigin}/#software` },
        datePublished: "2026-12-24T00:00:00Z",
        dateModified: "2026-12-24T00:00:00Z",
        publisher: { "@id": `${siteOrigin}/#organization` },
      },
    },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "@id": `${siteOrigin}/#software`,
        name: "Zilfu",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: `${siteOrigin}/`,
        description:
          "Plan, schedule, and publish social posts across every major network. Every plan includes unlimited posts, team members, and built-in approvals at one flat price, starting at $19/month.",
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "USD",
          lowPrice: "19",
          highPrice: "179",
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
    },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Zilfu", item: `${siteOrigin}/` },
          { "@type": "ListItem", position: 2, name: "Comparisons", item: `${siteOrigin}/vs` },
          { "@type": "ListItem", position: 3, name: "Mixpost alternative", item: url },
        ],
      },
    },
    {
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
    },
  ];
}

const link = "underline decoration-muted-foreground/40 underline-offset-4 hover:text-foreground";

function FeatureLink({
  to,
  icon: Icon,
  children,
}: {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      className="whitespace-nowrap text-foreground decoration-muted-foreground/40 underline-offset-[6px] hover:underline"
    >
      <span className="mr-2 inline-grid size-[1.15em] translate-y-[-0.08em] place-items-center rounded-md border bg-muted align-middle text-muted-foreground">
        <Icon className="size-[0.6em]" aria-hidden />
      </span>
      {children}
    </Link>
  );
}

type Side = "zilfu" | "mixpost";

// Each row names who comes out ahead, or null for a tie, so the table can
// show the verdict instead of leaving the reader to work it out.
const table: { title: string; rows: [string, string, string, Side | null][] }[] = [
  {
    title: "Hosted pricing",
    rows: [
      ["Cheapest plan", "$19 / month, 10 accounts", "$29 / month, 11 channels", "zilfu"],
      ["First teammate", "Included", "Needs Business, $79 / month", "zilfu"],
      ["Scheduled posts", "Unlimited", "100 to 5,000 in the queue", "zilfu"],
      ["150 accounts", "$179 / month", "$149 / month", "mixpost"],
      ["Free trial", "7 days, no card", "7 days, card needed", "zilfu"],
    ],
  },
  {
    title: "Hosted features",
    rows: [
      ["Posts wait for approval", "Every plan", "From Business, $79 / month", "zilfu"],
      ["Comment inbox", "Threads, Instagram, Facebook", "Coming soon", "zilfu"],
      ["API, webhooks and MCP", "Every plan", "From Momentum, $49 / month", "zilfu"],
      ["Link in bio", "Included", "Not listed", "zilfu"],
      ["AI writing and images", "None", "Credits included", "mixpost"],
    ],
  },
  {
    title: "Hosted channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest", "Yes", "Yes", null],
      ["X", "Every plan", "Self-hosted only", "zilfu"],
      ["YouTube", "Self-hosted only", "Yes", "mixpost"],
      ["Bluesky, Mastodon, Google Business", "Not yet", "Yes", "mixpost"],
      ["Instagram Stories", "None", "Yes", "mixpost"],
    ],
  },
  {
    title: "On your own server",
    rows: [
      ["Price with every network", "Free", "$299 once", "zilfu"],
      ["Updates", "Free", "1 year, then $299 a year", "zilfu"],
      ["Approvals, inbox and API", "Free", "Pro only", "zilfu"],
      ["License", "AGPL-3.0", "AGPL-3.0 Lite, commercial Pro", "zilfu"],
      ["Reselling to your customers", "No billing built in", "Enterprise, $1,199 once", "mixpost"],
    ],
  },
];

const tint: Record<Side, { pill: string; dot: string; icon: string }> = {
  zilfu: {
    pill: "bg-primary/10 ring-primary/30",
    dot: "bg-primary",
    icon: "text-primary",
  },
  mixpost: {
    pill: "bg-[#d97706]/10 ring-[#d97706]/30",
    dot: "bg-[#d97706]",
    icon: "text-[#d97706]",
  },
};

function Verdict({
  side,
  value,
  winner,
  mirror = false,
}: {
  side: Side;
  value: string;
  winner: Side | null;
  mirror?: boolean;
}) {
  const won = winner === side;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full py-1 text-pretty",
        won && cn("px-3 font-medium text-foreground ring-1", tint[side].pill),
        winner && !won && "text-muted-foreground",
        mirror && "flex-row-reverse text-right",
      )}
    >
      {won && <Check className={cn("size-3.5 shrink-0", tint[side].icon)} aria-hidden />}
      {value}
      {won && <span className="sr-only"> (ahead)</span>}
    </span>
  );
}

// One verdict per group, in words. Ties count toward the total, so a split
// group like Channels honestly reads "2 of 4".
function GroupVerdict({ zilfu, mixpost, rows }: { zilfu: number; mixpost: number; rows: number }) {
  if (zilfu === mixpost) {
    return <p className="text-xs text-muted-foreground">Even</p>;
  }

  const leader: Side = zilfu > mixpost ? "zilfu" : "mixpost";

  return (
    <p className="text-xs text-muted-foreground tabular-nums">
      <span className={cn("font-medium", tint[leader].icon)}>{names[leader]}</span> wins{" "}
      {Math.max(zilfu, mixpost)} of {rows}
    </p>
  );
}

const names: Record<Side, string> = { zilfu: "Zilfu", mixpost: "Mixpost" };

const columns = "grid grid-cols-[1fr_minmax(11rem,16rem)_1fr] gap-x-12";

function MobileRow({
  feature,
  values,
  winner,
}: {
  feature: string;
  values: Record<Side, string>;
  winner: Side | null;
}) {
  return (
    <div className="px-4 py-4 sm:hidden">
      <p className="font-medium">{feature}</p>
      <dl className="mt-3 space-y-2">
        {(["zilfu", "mixpost"] as const).map((side) => {
          return (
            <div key={side} className="flex items-center justify-between gap-4">
              <dt className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                <span className={cn("size-1.5 rounded-full", tint[side].dot)} aria-hidden />
                {names[side]}
              </dt>
              <dd
                className={cn(
                  "flex items-center justify-end gap-1.5 text-right text-pretty",
                  winner === side && "font-medium text-foreground",
                  winner && winner !== side && "text-muted-foreground",
                )}
              >
                {winner === side && (
                  <Check className={cn("size-3.5 shrink-0", tint[side].icon)} aria-hidden />
                )}
                {values[side]}
                {winner === side && <span className="sr-only"> (ahead)</span>}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

function HeadToHead() {
  return (
    <div className="mx-auto max-w-5xl">
      <div
        className={cn(
          columns,
          "sticky top-16 z-10 hidden items-end border-b bg-background/80 py-5 backdrop-blur-lg sm:grid",
        )}
      >
        <p className="text-right">
          <span className="block text-2xl font-semibold tracking-tight">Zilfu</span>
          <span className="text-sm text-muted-foreground">From $19 / month</span>
        </p>
        <p className="self-center text-center text-sm text-muted-foreground">vs</p>
        <p>
          <span className="block text-2xl font-semibold tracking-tight">Mixpost</span>
          <span className="text-sm text-muted-foreground">From $29 / month</span>
        </p>
      </div>

      {table.map((group, index) => {
        const wins = (side: Side) => {
          return group.rows.filter((row) => {
            return row[3] === side;
          }).length;
        };

        return (
          <section
            key={group.title}
            aria-label={group.title}
            className={cn("mt-12", index === 0 && "mt-0 sm:mt-12")}
          >
            <div className="flex items-center justify-between gap-4 pb-3">
              <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {group.title}
              </h3>
              <GroupVerdict
                zilfu={wins("zilfu")}
                mixpost={wins("mixpost")}
                rows={group.rows.length}
              />
            </div>
            <ul className="rounded-2xl border">
              {group.rows.map(([feature, zilfu, mixpost, winner]) => {
                return (
                  <li
                    key={feature}
                    className="border-b text-sm transition-colors last:border-b-0 hover:bg-muted/20"
                  >
                    <MobileRow feature={feature} values={{ zilfu, mixpost }} winner={winner} />
                    <div className={cn(columns, "hidden items-center px-3 py-3.5 sm:grid")}>
                      <span className="flex justify-end">
                        <span className="sr-only">Zilfu: </span>
                        <Verdict side="zilfu" value={zilfu} winner={winner} mirror />
                      </span>
                      <span className="text-center font-medium">{feature}</span>
                      <span>
                        <span className="sr-only">Mixpost: </span>
                        <Verdict side="mixpost" value={mixpost} winner={winner} />
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// Mixpost Cloud's published rates when billed monthly, as checked December 2026.
const mixpostPlans = [
  { name: "Spark", price: 29, channels: 11, users: 1 },
  { name: "Momentum", price: 49, channels: 24, users: 1 },
  { name: "Business", price: 79, channels: 48, users: 5 },
  { name: "Agency", price: 149, channels: 180, users: Infinity },
];

// Common setups priced on both, each on the smallest plan that holds it. The
// 20-account one is there because Mixpost is cheaper for one person with 11 to 24.
const scenarios = [
  { who: "One creator", setup: "1 person, 8 accounts", people: 1, accounts: 8 },
  { who: "One freelancer", setup: "1 person, 20 accounts", people: 1, accounts: 20 },
  { who: "Small team", setup: "4 people, 10 accounts", people: 4, accounts: 10 },
  { who: "Agency", setup: "8 people, 40 accounts", people: 8, accounts: 40 },
];

function price(scenario: (typeof scenarios)[number]) {
  const mixpost =
    mixpostPlans.find((candidate) => {
      return scenario.accounts <= candidate.channels && scenario.people <= candidate.users;
    }) ?? mixpostPlans[mixpostPlans.length - 1];

  const plan =
    plans.find((candidate) => {
      return scenario.accounts <= candidate.limit;
    }) ?? plans[plans.length - 1];

  return {
    mixpost,
    zilfu: plan,
    yearly: (mixpost.price - plan.price) * 12,
  };
}

function money(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}

const reasons = [
  {
    label: "Team",
    figure: "Approvals from $19",
    body: "Every plan has unlimited people and roles. What a writer schedules waits until someone approves it.",
    rival: "teams and approvals start at $79/month on Cloud, with five people.",
    icon: ShieldCheck,
  },
  {
    label: "Open source",
    figure: "One version, all of it free",
    body: "On your own server, Zilfu has every network, approvals, the inbox, analytics and the API.",
    rival: "Lite is free with fewer networks. The rest needs Pro, at $299 once.",
    icon: Code,
  },
  {
    label: "Posting",
    figure: "X included, no queue limit",
    body: "Schedule as many posts as you like, to X as well, on every hosted plan.",
    rival: "Cloud has no X, and holds 100 to 5,000 posts in the queue.",
    icon: InfinityIcon,
  },
];

const steps = [
  {
    icon: UserPlus,
    title: "Create your account",
    body: "Pick the plan that fits your account count, or install Zilfu on your own server.",
    time: "~20 seconds",
  },
  {
    icon: LinkIcon,
    title: "Connect your accounts",
    body: "Each network's official sign-in. No export or CSV.",
    time: "~30 seconds each",
  },
  {
    icon: Users,
    title: "Give everyone a role",
    body: "Invite writers as creators and clients as approvers. Nobody costs extra.",
    time: "~1 minute",
  },
];

const others = [
  ["Postiz", "/vs/postiz"],
  ["Buffer", "/vs/buffer"],
  ["Publer", "/vs/publer"],
] as const;

function SectionHeading({ title, lead }: { title: React.ReactNode; lead?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h2>
      {lead && <p className="mt-4 text-lg text-pretty text-muted-foreground">{lead}</p>}
    </div>
  );
}

export default function Page() {
  return (
    <>
      <main id="main-content" className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <section className="pt-16 text-center sm:pt-24">
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <ArrowLeftRight className="size-4" aria-hidden />
            Mixpost alternative
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
            The Mixpost alternative{" "}
            <span className="text-muted-foreground">with one version, not three.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-pretty text-muted-foreground">
            Mixpost keeps approvals, the inbox and most networks for its paid versions. Zilfu has
            one version with all of it: free on your own server, or hosted from $19/month with
            unlimited people.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" className="px-4">
              <a href={appUrl("/signup")}>
                Switch from Mixpost
                <ArrowRight aria-hidden />
              </a>
            </Button>
            <Button asChild size="lg" variant="outline" className="px-4">
              <a href="#compare">Compare side by side</a>
            </Button>
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-8 py-24 sm:py-32 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Scale className="size-8 text-foreground" aria-hidden />
            <h2 className="mt-6 max-w-64 text-2xl leading-tight font-medium tracking-tight text-balance">
              Mixpost comes in editions.{" "}
              <span className="text-muted-foreground">Zilfu comes with everything.</span>
            </h2>
            <p className="mt-4 max-w-64 text-muted-foreground">
              Mixpost is a mature tool with a fair one-time price, and it covers Bluesky, Mastodon
              and Google Business.
            </p>
          </div>
          <p className="text-2xl leading-[1.45] font-medium tracking-tight text-pretty text-muted-foreground sm:text-3xl">
            Add a second person on Mixpost Cloud, and the price goes to $79 a month. On your own
            server, Instagram needs the $299 version.{" "}
            <span className="text-foreground">Zilfu is flat from $19.</span> Bring the whole{" "}
            <FeatureLink to="/features/team" icon={Users}>
              team
            </FeatureLink>
            , route posts through{" "}
            <FeatureLink to="/features/approvals" icon={Check}>
              approvals
            </FeatureLink>
            , send clients branded{" "}
            <FeatureLink to="/features/analytics" icon={ChartNoAxesColumn}>
              reports
            </FeatureLink>{" "}
            and automate it with the{" "}
            <FeatureLink to="/features/api" icon={Code}>
              API
            </FeatureLink>
            . You can also run all of it on your own server, for free.
          </p>
        </section>

        <section
          id="compare"
          aria-labelledby="compare-title"
          className="scroll-mt-24 pb-24 sm:pb-32"
        >
          <SectionHeading
            title={
              <span id="compare-title">
                Zilfu vs Mixpost, <span className="text-muted-foreground">line by line.</span>
              </span>
            }
            lead="Mixpost takes extra networks, Stories and AI writing. Zilfu takes teams, X and a free version with everything in it."
          />
          <div className="mt-14">
            <HeadToHead />
          </div>
          <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-5 text-pretty text-muted-foreground">
            Published rates as of December 2026, billed monthly and before VAT: Spark $29, Momentum
            $49, Business $79 and Agency $149. Self-hosted licenses are paid once, for one domain.
            Zilfu's self-hosted version also posts to YouTube. Accurate to the best of our
            knowledge; verify on each provider's website.
          </p>
        </section>

        <section className="mx-auto grid max-w-5xl gap-10 pb-24 sm:pb-32 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="max-w-64 text-2xl leading-tight font-medium tracking-tight text-balance">
              What the same setup <span className="text-muted-foreground">costs.</span>
            </h2>
            <p className="mt-4 max-w-64 text-muted-foreground">
              Four common setups on the hosted versions, at December 2026 monthly rates. For one
              person with 11 to 24 accounts, Mixpost is cheaper.
            </p>
          </div>
          <ul className="border-t">
            {scenarios.map((scenario) => {
              const bill = price(scenario);

              return (
                <li key={scenario.who} className="border-b py-6 sm:py-7">
                  <p className="text-xl leading-snug font-medium tracking-tight sm:text-2xl">
                    {scenario.who}
                  </p>
                  <p className="mt-1 text-sm text-pretty text-muted-foreground">{scenario.setup}</p>
                  <dl className="mt-5 grid grid-cols-3 gap-4">
                    <div>
                      <dt className="text-xs text-muted-foreground">Mixpost {bill.mixpost.name}</dt>
                      <dd className="mt-1 text-xl font-medium tracking-tight text-muted-foreground tabular-nums sm:text-2xl">
                        {money(bill.mixpost.price)}
                        <span className="text-sm font-normal">/mo</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Zilfu {bill.zilfu.name}</dt>
                      <dd className="mt-1 text-xl font-medium tracking-tight tabular-nums sm:text-2xl">
                        {money(bill.zilfu.price)}
                        <span className="text-sm font-normal text-muted-foreground">/mo</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        {bill.yearly < 0 ? "Mixpost saves you" : "You keep"}
                      </dt>
                      <dd
                        className={cn(
                          "mt-1 text-xl font-medium tracking-tight tabular-nums sm:text-2xl",
                          bill.yearly < 0 ? "text-muted-foreground" : "text-primary",
                        )}
                      >
                        {money(Math.abs(bill.yearly))}
                        <span className="text-sm font-normal text-muted-foreground">/yr</span>
                      </dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="pb-24 sm:pb-32">
          <SectionHeading
            title={
              <>
                When the feature you need{" "}
                <span className="text-muted-foreground">is in the next version up.</span>
              </>
            }
            lead="The difference shows up when you add a second person, or want more than the free version."
          />
          <ul className="mx-auto mt-14 grid max-w-5xl gap-4 lg:grid-cols-3">
            {reasons.map((reason) => {
              const Icon = reason.icon;

              return (
                <li key={reason.label} className="flex flex-col rounded-[1.75rem] border p-7">
                  <span className="grid size-10 place-items-center rounded-xl bg-muted text-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div className="mt-6 flex flex-1 flex-col">
                    <p className="text-xs text-muted-foreground">{reason.label}</p>
                    <h3 className="mt-1.5 text-xl font-semibold tracking-tight">{reason.figure}</h3>
                    <p className="mt-2 mb-6 text-[15px] leading-6 text-pretty text-muted-foreground">
                      {reason.body}
                    </p>
                    <p className="mt-auto text-xs text-muted-foreground/70">
                      Mixpost: {reason.rival}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="pb-24 sm:pb-32">
          <SectionHeading
            title={
              <>
                Switch before lunch.{" "}
                <span className="text-muted-foreground">No export needed.</span>
              </>
            }
            lead="Let Mixpost publish what's queued, or rebuild the queue in Zilfu in minutes."
          />
          <ol className="mx-auto mt-14 grid max-w-5xl gap-4 lg:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;

              return (
                <li key={step.title} className="relative rounded-[1.75rem] border p-7">
                  <span className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{step.time}</span>
                  </span>
                  <h3 className="mt-6 font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-pretty text-muted-foreground">
                    {step.body}
                  </p>
                  {index < steps.length - 1 && (
                    <ArrowRight
                      className="absolute top-1/2 -right-3.5 z-10 hidden size-5 -translate-y-1/2 rounded-full bg-background text-muted-foreground lg:block"
                      aria-hidden
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <section className="pb-24 sm:pb-32">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
            Leaving Mixpost, <span className="text-muted-foreground">answered.</span>
          </h2>
          <div className="mx-auto mt-14 max-w-4xl border-t">
            {faq.map((item, index) => {
              return (
                <details key={item.question} open={index === 0} className="group border-b">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-7 text-xl font-medium tracking-tight text-muted-foreground transition-colors group-open:text-foreground hover:text-foreground sm:text-2xl [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <Plus
                      className="size-5 shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none"
                      aria-hidden
                    />
                  </summary>
                  <p className="-mt-2 max-w-2xl pb-8 text-lg leading-8 text-pretty text-muted-foreground">
                    {item.answer}
                  </p>
                </details>
              );
            })}
          </div>
          <p className="mx-auto mt-10 max-w-2xl text-center text-pretty text-muted-foreground">
            Still shopping? Compare Zilfu with{" "}
            {others.map(([name, path], index) => {
              return (
                <span key={path}>
                  <a href={path} className={link}>
                    {name}
                  </a>
                  {index < others.length - 2 ? ", " : index === others.length - 2 ? " and " : ""}
                </span>
              );
            })}
            , or see{" "}
            <Link to="/blog/open-source-social-media-scheduler" className={link}>
              six open source schedulers
            </Link>{" "}
            next to each other.
          </p>
        </section>
      </main>
      <FinalCta />
    </>
  );
}
