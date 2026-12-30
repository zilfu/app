import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Paper } from "~/components/ui/mock";
import { NetworkIcon } from "~/components/ui/network-icon";
import { Photo } from "~/components/ui/shot";
import type { NetworkKey } from "~/data/networks";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "sky" };

const pageTitle = "Social Media Analytics for Every Network, Explained | Zilfu";

const description =
  "Each account in its own network's metrics, every number defined in plain English, plus shareable reports and CSV export. Included on every plan from $19/month.";

const faq = [
  {
    question: "Is analytics included in every plan?",
    answer: "Yes. The full analytics dashboard is on every plan, starting at $19/month. No add-on.",
  },
  {
    question: "What metrics does Zilfu show?",
    answer:
      "Whatever the network reports for that account. Threads gives views, likes, replies, reposts and quotes; Instagram views, reach, likes, comments, saves and shares; Facebook Pages reach, Like and Love reactions, comments, shares and clicks; TikTok views, likes, comments and shares; Pinterest impressions, saves, pin clicks and outbound clicks; LinkedIn impressions plus the people-counting version of them, reactions, comments and reposts. X and Bluesky give likes, replies, reposts, quotes and bookmarks, and X adds impressions. YouTube gives views, likes and comments. Each comes with a plain-English definition of what it counts.",
  },
  {
    question: "Does Zilfu average metrics across platforms?",
    answer:
      "No, on purpose. An Instagram view and a Facebook reach are different things, and adding them produces a number that means nothing. You read one account at a time in its own units, and switching accounts is one click.",
  },
  {
    question: "What happens when a metric can't be collected?",
    answer:
      "It says so instead of reading zero. A metric the network never reports is simply absent; one blocked by a missing permission, retired by the platform or not yet synced shows the reason and, where a reconnect would fix it, that next step.",
  },
  {
    question: "How is engagement rate calculated?",
    answer:
      "Interactions divided by that network's own audience metric, with both parts named on the page. Where the platform publishes its own interaction total, as Instagram does, Zilfu uses it. The definition also says whether the denominator counts people or deliveries. Pinterest gets a save rate and an outbound click rate instead, and Bluesky has no rate, because Zilfu doesn't show its views.",
  },
  {
    question: "Can I track follower growth?",
    answer:
      "Yes. Daily snapshots plot the follower count from the moment analytics start collecting, on Instagram, Threads, Facebook, X, Bluesky, Pinterest and LinkedIn company pages, and YouTube subscribers. Pinterest adds monthly views, boards and pins; Facebook adds Page likes.",
  },
  {
    question: "Can I share reports with clients?",
    answer:
      "Yes. Publish a read-only link to an account's report that needs no login and can be revoked any time, or export every post's metrics for the range as a CSV.",
  },
  {
    question: "How often does the data update?",
    answer:
      "Automatically every four hours, and the dashboard shows when the account was last collected.",
  },
  {
    question: "Does Zilfu tell me the best time to post?",
    answer:
      "No. A recommended slot built on a handful of your own posts is too thin to schedule against. You get every post's publish time and metrics, on the page and in the CSV, so you can read your own pattern.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/analytics",
    crumbs: [{ name: "Analytics", path: "/features/analytics" }],
    faq,
  });
}

const best: { photo: string; text: string; on: NetworkKey; views: string; saves: string }[] = [
  {
    photo: "heart",
    text: "The winter blend is here",
    on: "instagram",
    views: "18.4K",
    saves: "612",
  },
  {
    photo: "stack",
    text: "First bake of the new oven",
    on: "instagram",
    views: "12.9K",
    saves: "388",
  },
  {
    photo: "espresso",
    text: "Two shots, no talking",
    on: "instagram",
    views: "9.7K",
    saves: "241",
  },
];

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="See what worked."
          rest="Do more of it."
          lead="Every account in its own network's numbers, each one explained in plain English. You'll know which posts earned their place and what to write next."
        >
          <Window name="analytics" tone="sky" className="h-96 sm:h-[42rem]" />
        </Hero>
      }
      blocks={[
        {
          title: "Your best post is trying to tell you something.",
          body: "Sort a month of posts by views, saves or comments. The winners sit at the top with the time they went out, so next week starts from proof.",
          points: [
            "Refreshed every 4 hours, by itself",
            "Daily follower counts from the day you connect",
            "Every post's numbers in one CSV",
          ],
          visual: (
            <Stage
              tone="cobalt"
              className="grid h-88 grid-cols-1 place-items-center p-5 sm:h-[30rem] sm:p-10"
            >
              <Paper className="w-full max-w-lg p-2 text-left">
                {best.map((post, index) => {
                  return (
                    <div
                      key={post.text}
                      className="flex items-center gap-3 rounded-xl p-2.5 first:bg-mist sm:gap-4 sm:p-3"
                    >
                      <span className="w-4 text-lg font-semibold text-slate tabular-nums">
                        {index + 1}
                      </span>
                      <Photo name={post.photo} className="size-14 rounded-xl sm:size-16" />
                      <span className="min-w-0 flex-1">
                        <span className="block leading-tight font-medium tight text-balance">
                          {post.text}
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 text-sm whitespace-nowrap text-slate">
                          <NetworkIcon name={post.on} className="size-3.5" />
                          {post.saves} saves
                        </span>
                      </span>
                      <span className="text-2xl heading tabular-nums">{post.views}</span>
                    </div>
                  );
                })}
              </Paper>
            </Stage>
          ),
        },
        {
          title: "A client report with your name on it. Not ours.",
          body: "Your logo, your color, your words at the top. Send one link and the client opens it without a login. It can keep itself up to date, or stay fixed on the month you're billing for.",
          points: ["Turn the link off any time", "Zilfu's branding can be switched off"],
          visual: <Window name="report" tone="navy" />,
        },
        {
          title: "A zero that means zero.",
          body: "An Instagram view and a Facebook reach are different things, so we never add them into one big flattering number. When a network won't share a metric, we tell you why instead of printing a 0.",
          visual: (
            <Stage className="grid h-88 grid-cols-1 place-items-center p-6 sm:h-[26rem]">
              <div className="grid w-full max-w-md gap-3 text-left">
                <Paper className="p-5">
                  <p className="flex items-baseline justify-between">
                    <span className="font-medium">Reach</span>
                    <span className="text-3xl heading">29.5K</span>
                  </p>
                  <p className="mt-2 text-slate">
                    Accounts that saw your posts. It counts people, so it's lower than views.
                  </p>
                </Paper>
                <Paper className="p-5">
                  <p className="flex items-baseline justify-between">
                    <span className="font-medium">Saves</span>
                    <span className="font-medium text-slate">Not shared by Threads</span>
                  </p>
                  <p className="mt-2 text-slate">
                    Threads doesn't report saves, so there is nothing to show.
                  </p>
                </Paper>
              </div>
            </Stage>
          ),
        },
      ]}
      swaps={{
        title: "Monday reports.",
        rest: "Minus the Monday.",
        rows: [
          ["Logging into six apps to find last week's numbers.", "Every account, one click apart."],
          [
            'Guessing what "reach" means on each network.',
            "Every metric says exactly what it counts.",
          ],
          [
            'Trusting a 0 that really means "no data".',
            "Missing metrics say why, and how to fix it.",
          ],
          ["Screenshotting dashboards into a slide deck.", "Send a read-only report link."],
          ["Copying numbers into a sheet by hand.", "Every post's metrics, one CSV."],
          ["Paying extra for the analytics add-on.", "On every plan, from $19 a month."],
        ],
      }}
      faq={faq}
      faqTitle="Before you dig in."
      related={[
        "/features/scheduling",
        "/features/ai-assistant",
        "/features/approvals",
        "/features/api",
      ]}
      final={{
        title: "Find your best post.",
        rest: "Then write three more like it.",
        lead: "Connect an account and see what last month was really worth. Seven days free, no card.",
      }}
    />
  );
}
