import { Link } from "react-router";
import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Code, Window } from "~/components/page/visuals";
import { Heading, Section } from "~/components/ui/section";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "night" };

const pageTitle = "Social Media Scheduling API, SDK, CLI and Webhooks | Zilfu";

const description =
  "A public API and signed webhooks on every plan, from $19 a month for 10 accounts. See the eight events, the limits, and how other schedulers compare.";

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
      "Your account already has a key under Settings, REST API. Send it as a Bearer token. Add extra tokens, one per machine or CI job, and revoke them one at a time. The same key works for the MCP server and the CLI.",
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
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/api",
    crumbs: [{ name: "API and webhooks", path: "/features/api" }],
    faq,
  });
}

const sdk = `import { createZilfuClient } from "@zilfu/sdk";

const api = createZilfuClient({ token: process.env.ZILFU_TOKEN });

// One post, two accounts, link in the first comment
const main = { content: "The winter blend is here" };

await api.posts.create({
  path: { space: 1 },
  body: {
    space_id: 1,
    at: "2027-01-07T09:00:00Z",
    comment: { content: "Order: juniper.example/shop", delay_minutes: 45 },
    items: [
      { account_id: 12, social: "instagram", main },
      { account_id: 13, social: "facebook", main },
    ],
  },
});`;

const cli = `$ zilfu posts create --space 1 \\
    --account 12 --account 13 \\
    --text "Fresh rolls at eight." \\
    --at 2027-01-07T08:30:00Z

id   account_id  status     scheduled_at
502  12          scheduled  2027-01-07T08:30
503  13          scheduled  2027-01-07T08:30`;

const hook = `{
  "event": "post.published",
  "data": {
    "post_id": 502,
    "permalink": "https://instagram.com/p/C8xY",
    "published_at": "2027-01-07T08:30:02Z"
  }
}`;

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

const link = "font-medium text-azure underline-offset-4 hover:underline";

const cell = "border-b border-line py-4 pr-6 align-top";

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
      className="-mx-5 mt-10 overflow-x-auto px-5 sm:mx-0 sm:px-0"
      role="region"
      aria-label={label}
      // The table can scroll sideways, so the keyboard must be able to reach it.
      tabIndex={0}
    >
      <table className={`w-full text-left ${className ?? ""}`}>
        <thead>
          <tr>
            {columns.map((column) => {
              return (
                <th
                  key={column}
                  scope="col"
                  className="border-b border-ink pr-6 pb-3 font-medium text-slate"
                >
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

function Webhooks() {
  return (
    <Section id="webhooks">
      <Heading
        title="Which webhooks does Zilfu send?"
        rest="Eight, on every plan."
        lead={
          <>
            Each message is signed with HMAC-SHA256, and a post to five accounts sends five
            messages, so you know which one failed. The{" "}
            <Link to="/docs/webhooks" className={link}>
              webhook guide
            </Link>{" "}
            has the fields and the code to check a signature.
          </>
        }
      />
      <Table label="Webhook events" columns={["Event", "Sent when"]}>
        {events.map(([event, when]) => {
          return (
            <tr key={event}>
              <th scope="row" className={`${cell} font-mono text-[0.9375rem] font-medium`}>
                {event}
              </th>
              <td className={`${cell} text-slate`}>{when}</td>
            </tr>
          );
        })}
      </Table>
    </Section>
  );
}

function Limits() {
  return (
    <Section>
      <div className="rounded-3xl bg-mist p-6 sm:rounded-4xl sm:p-12">
        <Heading title="What can't the API do?" rest="Better you hear it now." />
        <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {limits.map(({ title, text }) => {
            return (
              <div key={title} className="border-t border-deep/15 pt-5">
                <dt className="text-xl font-semibold tight">{title}</dt>
                <dd className="mt-2 leading-relaxed text-pretty text-slate">{text}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    </Section>
  );
}

function Schedulers() {
  return (
    <Section>
      <Heading
        title="Which social media schedulers have a public API and webhooks?"
        lead="These eight have both. The price is for 10 accounts, paid by the month unless we say otherwise, on the cheapest plan that fits. We checked each one on 27 December 2026."
      />
      <Table
        label="Schedulers with a public API and webhooks"
        columns={["Scheduler", "10 accounts, a month", "Public API", "Webhooks", "Sources"]}
        className="min-w-[56rem]"
      >
        {schedulers.map((scheduler) => {
          return (
            <tr key={scheduler.name} className="first:text-azure">
              <th scope="row" className={`${cell} text-lg font-semibold tight`}>
                {scheduler.name}
              </th>
              <td className={`${cell} text-lg font-semibold tight tabular-nums`}>
                {scheduler.price}
              </td>
              <td className={`${cell} text-slate`}>{scheduler.api}</td>
              <td className={`${cell} text-slate`}>{scheduler.webhooks}</td>
              <td className={`${cell} text-slate`}>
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
      <div className="mt-8 grid gap-x-12 gap-y-4 leading-relaxed text-pretty text-slate lg:grid-cols-2">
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
    </Section>
  );
}

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="Schedule from your code."
          rest="Hear back when it's live."
          lead="A public REST API and signed webhooks on every plan, from $19 a month for 10 accounts. A typed TypeScript SDK and a CLI come with it. No developer tier, no sales call."
          second={{ label: "Read the docs", href: "/docs/api-quickstart" }}
        >
          <Stage
            hour="night"
            decorative={false}
            className="grid grid-cols-1 gap-4 p-4 text-left sm:p-10 lg:grid-cols-12"
          >
            <Code title="schedule.ts" className="lg:col-span-7 lg:row-span-2">
              {sdk}
            </Code>
            <Code title="Terminal" className="lg:col-span-5">
              {cli}
            </Code>
            <Code title="POST to your webhook, seconds later" className="lg:col-span-5">
              {hook}
            </Code>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "Your first post before the coffee's cold.",
          body: "Your key is already in your settings. Send it as a Bearer token and you're in. The same key works for the CLI and the MCP server.",
          points: [
            "120 requests and 30 publishing calls a minute",
            "A token per machine, revoked one at a time",
            "Posts, media, slots, analytics, bio pages and webhooks",
          ],
          link: { label: "Open the API reference", to: "/docs/api" },
          visual: <Window name="api" hour="day" />,
        },
      ]}
      swaps={{
        title: "Code you don't have to write.",
        rows: [
          [
            "Paying for a developer tier just to get an API.",
            "The full REST API is on every plan.",
          ],
          ["Polling to see if a post went live.", "A signed webhook the moment it does, or fails."],
          ["An OAuth dance for a ten-line script.", "One key in a Bearer header."],
          ["Guessing what the response looks like.", "A typed TypeScript SDK."],
          ["Writing a script to post one thing.", "One line in the CLI."],
          ["One leaked key taking everything down.", "A token per machine, revoked one by one."],
        ],
      }}
      faq={faq}
      faqTitle="Before you write the first call."
      related={["/agents", "/features/ai-assistant", "/features/scheduling", "/features/analytics"]}
      final={{
        title: "Make the first call.",
        rest: "It's a good one.",
        lead: "Sign up, copy your key, schedule a post from your terminal. Seven days free, no card.",
      }}
    >
      <Webhooks />
      <Limits />
      <Schedulers />
    </FeaturePage>
  );
}
