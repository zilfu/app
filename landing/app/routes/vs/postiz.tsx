import { Button } from "@zilfu/design/button";
import { cn } from "@zilfu/design/utils";
import {
  ArrowLeftRight,
  ArrowRight,
  ChartNoAxesColumn,
  Check,
  Code,
  Link as LinkIcon,
  Plus,
  Scale,
  Server,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { Link } from "react-router";
import { FinalCta } from "~/components/final-cta";
import { appUrl } from "~/data/docs";
import { openGraphImage, siteOrigin } from "~/lib/meta";

const pageTitle = "Postiz Alternative — Approvals That Hold Posts, from $19/mo | Zilfu";

const description =
  "Zilfu and Postiz are both open source and free to self-host. Zilfu holds posts until someone approves them and starts at $19/mo for 10 accounts with unlimited teammates. Postiz covers more networks.";

const url = `${siteOrigin}/vs/postiz`;

const image = openGraphImage("/vs/postiz");

// Mirrors Plan::accountLimit() and Plan::monthlyPriceCents() in app/.
const plans = [
  { name: "Pro", limit: 10, price: 19 },
  { name: "Business", limit: 100, price: 79 },
  { name: "Scale", limit: 300, price: 179 },
];

const faq = [
  {
    question: "Is Zilfu a good Postiz alternative?",
    answer:
      "Yes, if a client or a manager has to approve posts before they go out. In Zilfu, a post by a writer stays on hold until someone approves it, on every plan. Postiz is the better choice if you need networks such as Bluesky, Mastodon or Reddit, or want AI to make images and videos for you.",
  },
  {
    question: "How much does Postiz cost?",
    answer:
      "As of December 2026, the hosted version costs $29 a month for 5 channels and one person, $39 for 10 channels with a team, $49 for 30 channels and $99 for 100 channels. Paying yearly is cheaper: $23, $31, $39 and $79 a month. Zilfu costs $19 a month for 10 accounts, $79 for 100 and $179 for 300, always with unlimited people.",
  },
  {
    question: "Does Postiz have an approval workflow?",
    answer:
      "It has a preview page. You send a link, and anyone who has it can read the post and leave a comment without an account. Its documentation says that there is no approved flag that blocks publishing, so someone on your team still has to schedule the post by hand. In Zilfu, the post goes out at its planned time as soon as it's approved, and never goes out if nobody approves it.",
  },
  {
    question: "Are Zilfu and Postiz both open source?",
    answer:
      "Yes. Both use the AGPL-3.0 license, and both are free on your own server with their features included. You still need your own developer app for each network, whichever one you choose.",
  },
  {
    question: "Which one is easier to self-host?",
    answer:
      "Zilfu needs one database, PostgreSQL, next to the app. Postiz needs PostgreSQL, Redis and Temporal, which its Docker setup includes. Both ask for at least 2 GB of memory. Zilfu needs a server with an Intel or AMD processor and doesn't run on ARM yet.",
  },
  {
    question: "What does Postiz do that Zilfu doesn't?",
    answer:
      "It posts to more than 30 networks, including YouTube on its hosted version, Bluesky, Mastodon, Reddit, Discord and Google Business. It publishes Instagram Stories, and its plans include AI images, AI videos and video clipping. Postiz is also the older project with the larger community. Zilfu became public in December 2026.",
  },
  {
    question: "Which networks does Zilfu support?",
    answer:
      "Instagram, Facebook, Threads, TikTok, LinkedIn, Pinterest and X. YouTube works when you run Zilfu on your own server, and isn't in the hosted version yet.",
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
        name: "Postiz alternative",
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
          { "@type": "ListItem", position: 3, name: "Postiz alternative", item: url },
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

type Side = "zilfu" | "postiz";

// Each row names who comes out ahead, or null for a tie, so the table can
// show the verdict instead of leaving the reader to work it out.
const table: { title: string; rows: [string, string, string, Side | null][] }[] = [
  {
    title: "Hosted pricing",
    rows: [
      ["Cheapest plan", "$19 / month, 10 accounts", "$29 / month, 5 channels", "zilfu"],
      ["First teammate", "Included", "Needs Team, $39 / month", "zilfu"],
      ["30 accounts", "$79 / month", "$49 / month", "postiz"],
      ["100 accounts", "$79 / month", "$99 / month", "zilfu"],
    ],
  },
  {
    title: "Approvals & clients",
    rows: [
      ["Posts wait for approval", "Every plan", "No, comments only", "zilfu"],
      ["Reviewing without a login", "Not yet", "Public preview link", "postiz"],
      ["Link for clients to connect accounts", "Included", "Included", null],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Self-hosted only", "Yes", "postiz"],
      ["Bluesky, Mastodon, Reddit", "Not yet", "Yes", "postiz"],
      ["Instagram Stories", "None", "Yes", "postiz"],
    ],
  },
  {
    title: "Engagement & content",
    rows: [
      ["Comment inbox", "Threads, Instagram, Facebook", "Named, not in its docs", null],
      ["Link in bio", "Included", "Not listed", "zilfu"],
      ["AI images and videos", "None", "Monthly allowance", "postiz"],
    ],
  },
  {
    title: "Self-hosting & automation",
    rows: [
      ["License", "AGPL-3.0", "AGPL-3.0", null],
      ["Price on your own server", "Free, every feature", "Free, every feature", null],
      ["Services to run", "PostgreSQL", "PostgreSQL, Redis, Temporal", "zilfu"],
      ["API, CLI, webhooks and MCP", "Every plan", "Every plan", null],
    ],
  },
];

const tint: Record<Side, { pill: string; dot: string; icon: string }> = {
  zilfu: {
    pill: "bg-primary/10 ring-primary/30",
    dot: "bg-primary",
    icon: "text-primary",
  },
  postiz: {
    pill: "bg-[#7c4dff]/10 ring-[#7c4dff]/30",
    dot: "bg-[#7c4dff]",
    icon: "text-[#7c4dff]",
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
function GroupVerdict({ zilfu, postiz, rows }: { zilfu: number; postiz: number; rows: number }) {
  if (zilfu === postiz) {
    return <p className="text-xs text-muted-foreground">Even</p>;
  }

  const leader: Side = zilfu > postiz ? "zilfu" : "postiz";

  return (
    <p className="text-xs text-muted-foreground tabular-nums">
      <span className={cn("font-medium", tint[leader].icon)}>{names[leader]}</span> wins{" "}
      {Math.max(zilfu, postiz)} of {rows}
    </p>
  );
}

const names: Record<Side, string> = { zilfu: "Zilfu", postiz: "Postiz" };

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
        {(["zilfu", "postiz"] as const).map((side) => {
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
          <span className="block text-2xl font-semibold tracking-tight">Postiz</span>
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
                postiz={wins("postiz")}
                rows={group.rows.length}
              />
            </div>
            <ul className="rounded-2xl border">
              {group.rows.map(([feature, zilfu, postiz, winner]) => {
                return (
                  <li
                    key={feature}
                    className="border-b text-sm transition-colors last:border-b-0 hover:bg-muted/20"
                  >
                    <MobileRow feature={feature} values={{ zilfu, postiz }} winner={winner} />
                    <div className={cn(columns, "hidden items-center px-3 py-3.5 sm:grid")}>
                      <span className="flex justify-end">
                        <span className="sr-only">Zilfu: </span>
                        <Verdict side="zilfu" value={zilfu} winner={winner} mirror />
                      </span>
                      <span className="text-center font-medium">{feature}</span>
                      <span>
                        <span className="sr-only">Postiz: </span>
                        <Verdict side="postiz" value={postiz} winner={winner} />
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

// Postiz's published rates when billed monthly, as checked December 2026.
const postizPlans = [
  { name: "Standard", price: 29, channels: 5, users: 1 },
  { name: "Team", price: 39, channels: 10, users: Infinity },
  { name: "Pro", price: 49, channels: 30, users: Infinity },
  { name: "Ultimate", price: 99, channels: 100, users: Infinity },
];

// Common setups priced on both, each on the smallest plan that holds it. The
// 25-account one is there because Postiz is cheaper between 11 and 30.
const scenarios = [
  { who: "One creator", setup: "1 person, 5 accounts", people: 1, accounts: 5 },
  { who: "Small team", setup: "4 people, 10 accounts", people: 4, accounts: 10 },
  { who: "Growing agency", setup: "4 people, 25 accounts", people: 4, accounts: 25 },
  { who: "Larger agency", setup: "8 people, 80 accounts", people: 8, accounts: 80 },
];

function price(scenario: (typeof scenarios)[number]) {
  const postiz =
    postizPlans.find((candidate) => {
      return scenario.accounts <= candidate.channels && scenario.people <= candidate.users;
    }) ?? postizPlans[postizPlans.length - 1];

  const plan =
    plans.find((candidate) => {
      return scenario.accounts <= candidate.limit;
    }) ?? plans[plans.length - 1];

  return {
    postiz,
    zilfu: plan,
    yearly: (postiz.price - plan.price) * 12,
  };
}

function money(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}

const reasons = [
  {
    label: "Approvals",
    figure: "Nothing goes out unchecked",
    body: "What a writer schedules waits until someone approves it. If nobody does, it never goes out.",
    rival: "clients can comment on a preview, but approval doesn't block publishing.",
    icon: ShieldCheck,
  },
  {
    label: "Team",
    figure: "Teammates from $19",
    body: "Writers, reviewers and clients are included on every plan, each with their own role.",
    rival: "the $29 plan is for one person, and teams start at $39/month.",
    icon: Users,
  },
  {
    label: "Self-hosting",
    figure: "One database to look after",
    body: "Zilfu runs with Docker and PostgreSQL, so there is less to update, back up and repair.",
    rival: "also free to host, but it needs PostgreSQL, Redis and Temporal.",
    icon: Server,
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
  ["Mixpost", "/vs/mixpost"],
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
            Postiz alternative
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
            The Postiz alternative{" "}
            <span className="text-muted-foreground">where posts wait for a yes.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-pretty text-muted-foreground">
            Both are open source, and both are free on your own server. In Zilfu, what your writers
            schedule stays on hold until someone approves it, and hosted plans start at $19/month
            for 10 accounts with unlimited people. Postiz covers more networks.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" className="px-4">
              <a href={appUrl("/signup")}>
                Switch from Postiz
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
              Postiz reaches more networks.{" "}
              <span className="text-muted-foreground">Zilfu keeps your posts under control.</span>
            </h2>
            <p className="mt-4 max-w-64 text-muted-foreground">
              Postiz has a large community and AI tools, and it's a great pick for Bluesky, Mastodon
              or Reddit.
            </p>
          </div>
          <p className="text-2xl leading-[1.45] font-medium tracking-tight text-pretty text-muted-foreground sm:text-3xl">
            When clients or managers have a say, a comment isn't enough. A post should wait until
            they agree. <span className="text-foreground">Zilfu is flat from $19.</span> Bring the
            whole{" "}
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
                Zilfu vs Postiz, <span className="text-muted-foreground">line by line.</span>
              </span>
            }
            lead="Postiz takes network breadth and AI media. Zilfu takes approvals, the entry price and a simpler server."
          />
          <div className="mt-14">
            <HeadToHead />
          </div>
          <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-5 text-pretty text-muted-foreground">
            Published rates as of December 2026, billed monthly: Standard $29, Team $39, Pro $49 and
            Ultimate $99. Billed yearly, they are $23, $31, $39 and $79 a month. Postiz names an
            inbox on its website, but its documentation doesn't describe one. Accurate to the best
            of our knowledge; verify on each provider's website.
          </p>
        </section>

        <section className="mx-auto grid max-w-5xl gap-10 pb-24 sm:pb-32 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="max-w-64 text-2xl leading-tight font-medium tracking-tight text-balance">
              What the same setup <span className="text-muted-foreground">costs.</span>
            </h2>
            <p className="mt-4 max-w-64 text-muted-foreground">
              Four common setups on the hosted versions, at December 2026 monthly rates. Between 11
              and 30 accounts, Postiz is cheaper.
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
                      <dt className="text-xs text-muted-foreground">Postiz {bill.postiz.name}</dt>
                      <dd className="mt-1 text-xl font-medium tracking-tight text-muted-foreground tabular-nums sm:text-2xl">
                        {money(bill.postiz.price)}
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
                        {bill.yearly < 0 ? "Postiz saves you" : "You keep"}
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
                When a comment <span className="text-muted-foreground">isn't an approval.</span>
              </>
            }
            lead="The difference shows up when other people have a say in what you post."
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
                      Postiz: {reason.rival}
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
            lead="Let Postiz publish what's queued, or rebuild the queue in Zilfu in minutes."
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
            Leaving Postiz, <span className="text-muted-foreground">answered.</span>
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
