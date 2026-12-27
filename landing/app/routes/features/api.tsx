import { Button } from "@zilfu/design/button";
import { cn } from "@zilfu/design/utils";
import { ArrowRight, Code as CodeIcon, Plus, Terminal, Webhook } from "lucide-react";
import { Link } from "react-router";
import { FinalCta } from "~/components/final-cta";
import { appUrl } from "~/data/docs";
import { openGraphImage, siteOrigin } from "~/lib/meta";

const pageTitle = "Social Media Scheduling API, SDK, CLI and Webhooks | Zilfu";

const description =
  "A public API and signed webhooks on every plan, from $19 a month for 10 accounts. See the eight events, the limits, and how other schedulers compare.";

const url = `${siteOrigin}/features/api`;

const image = openGraphImage("/features/api");

const faq = [
  {
    question: "Is API access included?",
    answer:
      "Yes. Every plan has the full REST API and webhooks, with no developer add-on or higher tier to unlock. Plans start at $19 a month for 10 accounts and $39 for 30, and the 7-day trial needs no card. On your own server, both are free.",
  },
  {
    question: "Which social media schedulers have a public API and webhooks?",
    answer:
      "Zilfu, TryPost, FeedHive, PostEverywhere, Postiz, Zernio, Mixpost and ContentStudio have both. For 10 accounts, monthly prices run from $19 for Zilfu and TryPost to $69 for ContentStudio, checked on 27 December 2026. Buffer has a public API, but its documentation lists no webhooks.",
  },
  {
    question: "How do I authenticate?",
    answer:
      "Your account already has a key under Settings → REST API. Send it as a Bearer token. Add extra tokens, one per machine or CI job, and revoke them one at a time. The same key works for the MCP server and the CLI.",
  },
  {
    question: "What can the API do?",
    answer:
      "Create, schedule and draft posts to several accounts at once, with a first comment; retry failed posts; upload media; manage slots, the queue, accounts and link-in-bio pages; read account analytics; invite team members; and manage webhooks. Connecting a new social account happens in the app.",
  },
  {
    question: "Which webhook events are there?",
    answer:
      "Post scheduled, published and failed; first comment published and failed; new comment received; and account connected or disconnected. Every delivery is signed so you can verify it.",
  },
  {
    question: "Are there rate limits?",
    answer:
      "Yes: 120 API requests a minute, and 30 publishing requests a minute per user. Every response carries the rate-limit headers.",
  },
  {
    question: "Is there an SDK or a CLI?",
    answer:
      "Both. @zilfu/sdk is a typed TypeScript client, and @zilfu/cli gives you the zilfu command for scripts and the terminal.",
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
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Zilfu",
            item: `${siteOrigin}/`,
          },
          { "@type": "ListItem", position: 2, name: "API", item: url },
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

// The colors of the code below.
const tone = {
  k: "text-[#c792ea]",
  s: "text-[#c3e88d]",
  n: "text-[#f78c6c]",
  p: "text-[#82aaff]",
  c: "text-muted-foreground",
  ok: "text-primary",
  t: "",
};

type Line = [keyof typeof tone, string][];

const sdk: Line[] = [
  [
    ["k", "import"],
    ["t", " { createZilfuClient } "],
    ["k", "from"],
    ["s", ' "@zilfu/sdk"'],
    ["t", ";"],
  ],
  [],
  [
    ["k", "const"],
    ["t", " api = "],
    ["p", "createZilfuClient"],
    ["t", "({"],
  ],
  [
    ["t", "  token: process.env."],
    ["n", "ZILFU_TOKEN"],
    ["t", ","],
  ],
  [["t", "});"]],
  [],
  [["c", "// One post, two accounts, link in the first comment"]],
  [
    ["k", "const"],
    ["t", " main = { content: "],
    ["s", '"The spring line is live ✨"'],
    ["t", " };"],
  ],
  [
    ["k", "await"],
    ["t", " api.posts."],
    ["p", "create"],
    ["t", "({"],
  ],
  [
    ["t", "  path: { space: "],
    ["n", "1"],
    ["t", " },"],
  ],
  [["t", "  body: {"]],
  [
    ["t", "    space_id: "],
    ["n", "1"],
    ["t", ","],
  ],
  [
    ["t", "    at: "],
    ["s", '"2026-10-23T09:00:00Z"'],
    ["t", ","],
  ],
  [["t", "    comment: {"]],
  [
    ["t", "      content: "],
    ["s", '"Shop it: lumenstudio.co/spring"'],
    ["t", ","],
  ],
  [
    ["t", "      delay_minutes: "],
    ["n", "45"],
    ["t", ","],
  ],
  [["t", "    },"]],
  [["t", "    items: ["]],
  [
    ["t", "      { account_id: "],
    ["n", "12"],
    ["t", ", social: "],
    ["s", '"instagram"'],
    ["t", ", main },"],
  ],
  [
    ["t", "      { account_id: "],
    ["n", "13"],
    ["t", ", social: "],
    ["s", '"facebook"'],
    ["t", ", main },"],
  ],
  [["t", "    ],"]],
  [["t", "  },"]],
  [["t", "});"]],
];

const cli: Line[] = [
  [
    ["ok", "$"],
    ["t", " zilfu posts create --space 1 \\"],
  ],
  [["t", "    --account 12 --account 13 \\"]],
  [
    ["t", "    --text "],
    ["s", '"Ship day."'],
    ["t", " \\"],
  ],
  [["t", "    --at 2026-10-23T09:00:00Z"]],
  [],
  [["c", "id   account_id  status     scheduled_at"]],
  [
    ["t", "502  12          "],
    ["ok", "scheduled"],
    ["t", "  2026-10-23T09:00"],
  ],
  [
    ["t", "503  13          "],
    ["ok", "scheduled"],
    ["t", "  2026-10-23T09:00"],
  ],
];

const hook: Line[] = [
  [["t", "{"]],
  [
    ["t", "  "],
    ["p", '"event"'],
    ["t", ": "],
    ["s", '"post.published"'],
    ["t", ","],
  ],
  [
    ["t", "  "],
    ["p", '"data"'],
    ["t", ": {"],
  ],
  [
    ["t", "    "],
    ["p", '"post_id"'],
    ["t", ": "],
    ["n", "502"],
    ["t", ","],
  ],
  [
    ["t", "    "],
    ["p", '"permalink"'],
    ["t", ": "],
    ["s", '"https://instagram.com/p/C8xY"'],
    ["t", ","],
  ],
  [
    ["t", "    "],
    ["p", '"published_at"'],
    ["t", ": "],
    ["s", '"2026-10-23T09:00:02Z"'],
  ],
  [["t", "  }"]],
  [["t", "}"]],
];

function Code({
  lines,
  numbered = false,
  className,
}: {
  lines: Line[];
  numbered?: boolean;
  className?: string;
}) {
  return (
    <pre className={cn("overflow-hidden font-mono leading-[1.7] whitespace-pre", className)}>
      {lines.map((line, index) => {
        return (
          <div key={index} className="flex">
            {numbered && (
              <span className="mr-5 w-5 shrink-0 text-right text-muted-foreground/40 select-none">
                {index + 1}
              </span>
            )}
            <span>
              {line.length === 0
                ? " "
                : line.map(([kind, text], part) => {
                    return (
                      <span key={part} className={tone[kind]}>
                        {text}
                      </span>
                    );
                  })}
            </span>
          </div>
        );
      })}
    </pre>
  );
}

function Panel({
  icon: Icon,
  title,
  aside,
  className,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("overflow-hidden rounded-xl border bg-[#0d0f12]", className)}>
      <p className="flex items-center gap-2 border-b px-3.5 py-2.5 text-[11px] text-muted-foreground">
        <Icon className="size-3.5" />
        {title}
        {aside && <span className="ml-auto">{aside}</span>}
      </p>
      <div className="p-3.5">{children}</div>
    </div>
  );
}

function AppPreview() {
  return (
    <div className="rounded-3xl border bg-muted/20 p-2 sm:p-3" aria-hidden>
      <div className="max-h-[26rem] overflow-hidden rounded-2xl border bg-background mask-b-from-45% p-4 text-left sm:max-h-[30rem] sm:p-5">
        <div className="grid gap-2.5 md:grid-cols-5">
          <Panel
            icon={CodeIcon}
            className="md:col-span-3"
            title={
              <span className="flex gap-3">
                <span className="text-foreground">schedule.ts</span>
                <span>TypeScript SDK</span>
              </span>
            }
            aside={<span className="font-mono">@zilfu/sdk</span>}
          >
            <Code lines={sdk} numbered className="text-[13px] sm:text-[15px]" />
          </Panel>

          <div className="grid content-start gap-2.5 max-md:hidden md:col-span-2">
            <Panel
              icon={Terminal}
              title="Terminal"
              aside={<span className="font-mono">@zilfu/cli</span>}
            >
              <Code lines={cli} className="text-xs sm:text-[13px]" />
            </Panel>

            <Panel
              icon={Webhook}
              title={<span className="text-foreground">POST acme.com/webhook</span>}
              aside={
                <span className="rounded bg-[#3fae5a]/15 px-1.5 py-px text-[#3fae5a]">200</span>
              }
            >
              <Code lines={hook} className="text-xs sm:text-[13px]" />
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}

const chores: { when: string; now: React.ReactNode; before: string }[] = [
  {
    when: "Access",
    before: "Paying for a developer tier just to get an API.",
    now: "The full REST API is on every plan.",
  },
  {
    when: "Knowing what happened",
    before: "Polling a dashboard to see if a post went live.",
    now: "A signed webhook the moment it publishes, fails or gets a comment.",
  },
  {
    when: "Auth",
    before: "An OAuth dance for a ten-line script.",
    now: "One key in a Bearer header.",
  },
  {
    when: "Types",
    before: "Guessing what the response looks like.",
    now: "A typed TypeScript SDK.",
  },
  {
    when: "One-offs",
    before: "Writing a script to post one thing.",
    now: "One line in the CLI.",
  },
  {
    when: "Leaked keys",
    before: "One leaked key taking everything down.",
    now: "A token per machine, revoked one by one.",
  },
  {
    when: "Coverage",
    before: "An API that only does posts.",
    now: "Posts, media, slots, analytics, bio pages and webhooks.",
  },
];

const shapes = ["sm:col-span-2", "sm:row-span-2", "", "", "", "", "sm:col-span-2"];

const hero = new Set([0, 1, 6]);

const events: [string, string][] = [
  ["post.scheduled", "A post gets a publishing time, or an approved post is scheduled"],
  ["post.published", "A post is live. The message has its link"],
  ["post.failed", "A post failed after the last automatic try. The message has the error"],
  ["comment.published", "Your follow-up comment is live"],
  ["comment.failed", "Your follow-up comment failed"],
  ["comment.received", "Someone comments on one of your posts"],
  ["account.connected", "A social account is connected"],
  ["account.disconnected", "A social account is deleted from Zilfu"],
];

const limits: { title: string; text: string }[] = [
  {
    title: "Connect a social account",
    text: "You connect and reconnect accounts in the app, because each network asks you to sign in.",
  },
  {
    title: "Approve a post",
    text: "Approving stays with a person, in the app or on the client's review page.",
  },
  {
    title: "Read or answer comments",
    text: "A webhook tells you about a new comment. You answer it in the inbox.",
  },
  {
    title: "Send old webhook messages again",
    text: "Zilfu tries three times over about two minutes and keeps no list. After that, read the state from the API.",
  },
];

/** Prices are for 10 accounts, paid monthly unless the row says otherwise. */
const schedulers: {
  name: string;
  price: string;
  api: string;
  webhooks: string;
  sources: [string, string][];
}[] = [
  {
    name: "Zilfu",
    price: "$19",
    api: "Every plan",
    webhooks: "8 events, signed, 3 tries",
    sources: [
      ["pricing", "/pricing"],
      ["webhooks", "/docs/webhooks"],
    ],
  },
  {
    name: "TryPost",
    price: "$19",
    api: "Every plan",
    webhooks: "8 events, signed, 3 tries",
    sources: [
      ["pricing", "https://trypost.it/en/pricing"],
      ["webhooks", "https://docs.trypost.it/knowledge-base/settings/webhooks.md"],
    ],
  },
  {
    name: "FeedHive",
    price: "$22, billed yearly",
    api: "Yes, plan not stated",
    webhooks: "4 events, signed, you resend by hand",
    sources: [
      ["pricing", "https://www.feedhive.com/pricing"],
      ["webhooks", "https://docs.feedhive.com/webhooks/introduction"],
    ],
  },
  {
    name: "PostEverywhere",
    price: "$29",
    api: "Every plan",
    webhooks: "13 events, signed, 6 tries",
    sources: [
      ["pricing", "https://posteverywhere.ai/pricing"],
      ["webhooks", "https://posteverywhere.ai/docs/webhooks"],
    ],
  },
  {
    name: "Postiz",
    price: "$39",
    api: "Every plan",
    webhooks: "When a post publishes. Signing not documented",
    sources: [
      ["pricing", "https://postiz.com/pricing"],
      ["webhooks", "https://docs.postiz.com/general/automations/webhooks"],
    ],
  },
  {
    name: "Zernio",
    price: "$48",
    api: "Every plan",
    webhooks: "Many events, signed, 7 tries over 51 hours",
    sources: [
      ["pricing", "https://zernio.com/pricing"],
      ["webhooks", "https://docs.zernio.com/webhooks"],
    ],
  },
  {
    name: "Mixpost Cloud",
    price: "$49",
    api: "From Momentum, not on Spark at $29",
    webhooks: "8 events, signed, up to 3 tries",
    sources: [
      ["pricing", "https://mixpost.app/pricing"],
      ["webhooks", "https://docs.mixpost.app/webhooks/"],
    ],
  },
  {
    name: "ContentStudio",
    price: "$69",
    api: "Every plan, with a monthly request limit",
    webhooks: "7 events, signed. Retries not documented",
    sources: [
      ["pricing", "https://contentstudio.io/pricing"],
      [
        "webhooks",
        "https://docs.contentstudio.io/articles/public-webhooks-in-contentstudio-7712cb06",
      ],
    ],
  },
];

const link =
  "font-medium text-foreground underline decoration-primary/40 underline-offset-4 hover:decoration-primary";

function Table({
  label,
  columns,
  className,
  children,
}: {
  label: string;
  columns: string[];
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="overflow-x-auto rounded-2xl border"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table className={cn("w-full border-collapse text-left text-sm", className)}>
        <thead>
          <tr className="border-b bg-muted/20">
            {columns.map((column) => {
              return (
                <th key={column} scope="col" className="px-5 py-4 font-medium">
                  {column}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Events() {
  return (
    <section className="mx-auto max-w-5xl pb-24 sm:pb-32">
      <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Which webhooks <span className="text-muted-foreground">does Zilfu send?</span>
      </h2>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-pretty text-muted-foreground">
        Eight events, on every plan. Each message is signed with HMAC-SHA256, and a post to five
        accounts sends five messages, so you know which one failed. The{" "}
        <Link to="/docs/webhooks" className={link}>
          webhook guide
        </Link>{" "}
        has the fields and the code to check a signature.
      </p>
      <div className="mt-10">
        <Table label="Webhook events" columns={["Event", "Sent when"]}>
          {events.map(([event, when]) => {
            return (
              <tr key={event} className="border-b last:border-b-0">
                <th scope="row" className="px-5 py-3.5 font-mono text-[13px] font-normal">
                  {event}
                </th>
                <td className="px-5 py-3.5 text-muted-foreground">{when}</td>
              </tr>
            );
          })}
        </Table>
      </div>

      <h2 className="mt-24 text-3xl font-semibold tracking-tight sm:mt-32 sm:text-4xl">
        What can't <span className="text-muted-foreground">the API do?</span>
      </h2>
      <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
        {limits.map(({ title, text }) => {
          return (
            <div key={title} className="border-t pt-5">
              <dt className="font-medium">{title}</dt>
              <dd className="mt-2 text-pretty text-muted-foreground">{text}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

function Comparison() {
  return (
    <section className="mx-auto max-w-5xl pb-24 sm:pb-32">
      <h2 className="max-w-3xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        Which social media schedulers{" "}
        <span className="text-muted-foreground">have a public API and webhooks?</span>
      </h2>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-pretty text-muted-foreground">
        These eight have both. The price is for 10 accounts, paid by the month unless we say
        otherwise, on the cheapest plan that fits. We checked each one on 27 December 2026.
      </p>
      <div className="mt-10">
        <Table
          label="Schedulers with a public API and webhooks"
          columns={["Scheduler", "10 accounts, a month", "Public API", "Webhooks", "Sources"]}
          className="min-w-3xl"
        >
          {schedulers.map((scheduler) => {
            return (
              <tr key={scheduler.name} className="border-b align-top last:border-b-0">
                <th scope="row" className="px-5 py-4 font-medium">
                  {scheduler.name}
                </th>
                <td className="px-5 py-4 tabular-nums">{scheduler.price}</td>
                <td className="px-5 py-4 text-muted-foreground">{scheduler.api}</td>
                <td className="px-5 py-4 text-muted-foreground">{scheduler.webhooks}</td>
                <td className="px-5 py-4 text-muted-foreground">
                  {scheduler.sources.map(([label, href], index) => {
                    return (
                      <span key={href}>
                        {index > 0 && ", "}
                        <a href={href} className={link}>
                          {label}
                        </a>
                      </span>
                    );
                  })}
                </td>
              </tr>
            );
          })}
        </Table>
      </div>
      <div className="mt-8 max-w-2xl space-y-4 text-pretty text-muted-foreground">
        <p>
          We make Zilfu, so here is when to pick another one. Zernio keeps trying for 51 hours,
          which suits a server that can be down for a while. TryPost has no account limit on its $19
          plan. Postiz covers more than 30 networks.
        </p>
        <p>
          Buffer has a public API on every plan, but its documentation lists no webhooks, so you
          have to keep asking whether a post went out. Later, Loomly and SocialBee have no public
          API. If you build a product where your own customers connect their accounts, read our{" "}
          <Link to="/blog/social-media-scheduling-api" className={link}>
            comparison of scheduling APIs
          </Link>{" "}
          instead.
        </p>
      </div>
    </section>
  );
}

function ChoreGrid() {
  return (
    <ul className="grid gap-4 sm:auto-rows-[18rem] sm:grid-cols-2">
      {chores.map((item, index) => {
        return (
          <li
            key={item.when}
            className={cn(
              "flex min-h-64 flex-col rounded-[1.75rem] bg-muted/40 p-7 sm:p-8",
              shapes[index],
            )}
          >
            <p className="text-sm font-semibold text-primary">{item.when}</p>
            <p
              className={cn(
                "mt-3 max-w-md font-semibold tracking-tight text-balance text-muted-foreground/60 line-through decoration-primary/80 decoration-2",
                hero.has(index) ? "text-2xl/[1.2] sm:text-[1.75rem]/[1.15]" : "text-xl/[1.25]",
              )}
            >
              {item.before}
            </p>
            <p
              className={cn(
                "mt-auto max-w-md pt-8 font-semibold tracking-tight text-balance",
                hero.has(index) ? "text-[1.75rem]/[1.15] sm:text-[2rem]/[1.1]" : "text-2xl/[1.2]",
              )}
            >
              {item.now}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Ctas() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button asChild size="lg" className="px-4">
        <a href={appUrl("/signup")}>
          Get started
          <ArrowRight aria-hidden />
        </a>
      </Button>
      <Button asChild size="lg" variant="outline" className="px-4">
        <Link to="/docs/api-quickstart">Read the docs</Link>
      </Button>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <main id="main-content" className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <section className="pt-16 text-center sm:pt-24">
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <CodeIcon className="size-4" aria-hidden />
            Developer API
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
            Schedule from your code.{" "}
            <span className="text-muted-foreground">Hear back when it's live.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-pretty text-muted-foreground">
            Zilfu has a public REST API and signed webhooks on every plan, from $19 a month for 10
            accounts. A typed TypeScript SDK and a CLI come with it.
          </p>
          <div className="mt-10">
            <Ctas />
          </div>
          <div className="mt-16 sm:mt-20">
            <AppPreview />
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-10 py-24 sm:py-32 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="max-w-64 text-2xl leading-tight font-medium tracking-tight text-balance">
              Less glue code. <span className="text-muted-foreground">More shipping.</span>
            </h2>
            <p className="mt-4 max-w-64 text-muted-foreground">
              Cross out the workarounds. Keep the automation.
            </p>
          </div>
          <ChoreGrid />
        </section>

        <Events />

        <Comparison />

        <section className="pb-24 sm:pb-32">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
            Before you <span className="text-muted-foreground">write the first call.</span>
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
        </section>
      </main>
      <FinalCta />
    </>
  );
}
