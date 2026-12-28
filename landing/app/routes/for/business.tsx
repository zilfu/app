import { Link } from "react-router";
import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Note, Paper, PostRow } from "~/components/ui/mock";
import { NetworkIcon } from "~/components/ui/network-icon";
import { Heading, Section } from "~/components/ui/section";
import { Phone, Photo } from "~/components/ui/shot";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "noon" };

const pageTitle = "Social Media Scheduler for Businesses with Multiple Accounts | Zilfu";

const description =
  "Manage every store, location and brand profile in one place. Schedule across multiple Instagram, Facebook and TikTok accounts, add colleagues free, and give the owner sign-off. From $19/mo.";

const faq = [
  {
    question: "Can I schedule to multiple Instagram or Facebook accounts?",
    answer:
      "Yes. A workspace holds as many accounts per network as you connect: multiple Instagram, Facebook or TikTok profiles, scheduled side by side. There are no per-network limits; your plan caps only the total number of connected accounts.",
  },
  {
    question: "Can a colleague help without paying for a seat?",
    answer:
      "Yes. Every plan includes unlimited team members. Invite a colleague or store manager to schedule alongside you at no extra cost, and nobody has to share a password.",
  },
  {
    question: "Can the owner see the schedule without editing it?",
    answer:
      "Yes. Invite them as an Approver: they see the schedule and analytics and sign off on what is queued, while billing stays hidden. They cannot create, edit, publish or delete a post.",
  },
  {
    question: "Can leadership approve posts before they go live?",
    answer:
      "Yes. Send a post for sign-off and it waits in a Pending state until an approver accepts it or requests changes with a note. Approvals are included on every plan.",
  },
  {
    question: "How much does Zilfu cost?",
    answer:
      "Pro is $19/month for 10 connected accounts, Growth is $39/month for 30, Business is $79/month for 100, and Scale is $179/month for 300. Every plan includes unlimited team members and posts.",
  },
  {
    question: "I run several locations. Does that work?",
    answer:
      "Yes. Connect each location's accounts in one workspace, or split them across separate workspaces (unlimited on every plan) and manage them all from one login.",
  },
  {
    question: "Which networks can I schedule to?",
    answer: "Instagram, TikTok, YouTube, LinkedIn, Threads, Pinterest, Facebook, and X.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/for/business",
    crumbs: [{ name: "For business", path: "/for/business" }],
    faq,
  });
}

const week = [
  ["espresso", "New beans are in", "Mon 8:30"],
  ["tulip", "How we steam oat milk", "Tue 9:00"],
  ["swirl", "Rolls out of the oven at 8", "Wed 8:00"],
  ["glasses", "Meet Sam, on the bar since June", "Thu 12:15"],
  ["loaf", "Friday loaves. Forty of them", "Fri 7:30"],
] as const;

const people = [
  ["You", "Run the whole thing.", "Every account, every shop, the posting times and who gets in."],
  [
    "A colleague",
    "Help, without your password.",
    "They write and schedule for the shops you choose. Take them off any time.",
  ],
  [
    "The owner",
    "See it all. Sign off. Touch nothing.",
    "They read the plan, tap approve and check the numbers. They can't break a thing.",
  ],
];

const link = "font-medium text-azure underline-offset-4 hover:underline";

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="Post all week."
          rest="Sit down once."
          lead="You didn't open a shop to think up posts on your phone. Write the week in one go, pick the days, and Zilfu publishes to Instagram, Facebook, TikTok and more while you serve customers."
        >
          <div
            className="relative isolate h-[36rem] overflow-hidden rounded-3xl sm:h-[42rem] sm:rounded-4xl"
            aria-hidden
          >
            <Photo name="cafe" className="absolute inset-0 -z-10 size-full" />
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/70 via-black/20 to-black/10" />
            <div className="absolute inset-x-4 bottom-4 grid grid-cols-1 gap-2.5 text-left sm:right-auto sm:bottom-10 sm:left-10 sm:w-[27rem]">
              {week.map(([photo, text, time], index) => {
                return (
                  <PostRow
                    key={text}
                    photo={photo}
                    text={text}
                    time={time}
                    on={index % 2 ? ["tiktok", "instagram"] : ["instagram", "facebook"]}
                    state={index === 0 ? "posted" : "approved"}
                  />
                );
              })}
              <Note className="mt-1">Written on Sunday, in 40 minutes</Note>
            </div>
          </div>
        </Hero>
      }
      blocks={[
        {
          title: "When the shop gets busy, posting is the first thing to stop.",
          body: "So take it out of the busy part. Set your posting times once, fill them in one sitting and let the week run. If a post can't go out, you get an email.",
          points: ["All your accounts in one calendar", "Unlimited posts on every plan"],
          link: { label: "How scheduling works", to: "/features/scheduling" },
          visual: <Window name="calendar-grid" hour="dawn" />,
        },
        {
          title: "Two shops, or twelve. One login.",
          body: "Keep every location in one workspace and post to all of them at once. Or give each shop its own calendar and its own bio page. Workspaces are unlimited, so split it the way you run it.",
          link: { label: "Multiple accounts", to: "/features/multiple-accounts" },
          visual: (
            <Stage hour="noon" className="grid place-items-center px-4 py-8 sm:h-[30rem]">
              <ul className="grid w-full max-w-md gap-3 text-left">
                {(
                  [
                    ["Downtown", "cafe", 4],
                    ["Harbor", "oak", 3],
                    ["Airport", "shot", 2],
                  ] as const
                ).map(([shop, photo, count]) => {
                  return (
                    <li key={shop}>
                      <Paper className="flex items-center gap-4 rounded-3xl p-4">
                        <Photo name={photo} className="size-13 rounded-2xl sm:size-16" />
                        <span className="flex-1">
                          <span className="block text-lg font-semibold tight sm:text-xl">
                            {shop}
                          </span>
                          <span className="text-slate">{count} accounts</span>
                        </span>
                        <span className="flex gap-1.5">
                          {(["instagram", "facebook", "tiktok", "threads"] as const)
                            .slice(0, count)
                            .map((key) => {
                              return <NetworkIcon key={key} name={key} />;
                            })}
                        </span>
                      </Paper>
                    </li>
                  );
                })}
              </ul>
            </Stage>
          ),
        },
        {
          title: "The owner says yes from the sofa.",
          body: "Send the week for approval. The owner opens a link, reads the posts and taps approve. Nothing goes out before that, and nothing gets edited behind your back.",
          link: { label: "Approvals", to: "/features/approvals" },
          visual: (
            <Stage hour="dusk" className="h-[27rem] sm:h-[32rem]">
              <Phone
                name="approve"
                alt=""
                className="absolute top-10 left-1/2 w-64 -translate-x-1/2 text-left sm:w-72"
              />
            </Stage>
          ),
        },
      ]}
      swaps={{
        title: "You know this week.",
        rest: "Here's the other one.",
        rows: [
          ["Five profiles, three apps, one tired thumb.", "Every account in one calendar."],
          ["Sharing the password so a colleague can help.", "They get their own login, for $0."],
          ["Showing the owner screenshots of what's planned.", "They open it and approve it."],
          ["Paying for enterprise software you use a tenth of.", "$19 a month, all of it useful."],
          [
            "Posting at closing time, when nobody's looking.",
            "It goes out at the hour you picked.",
          ],
        ],
      }}
      faq={faq}
      faqTitle="Shopkeepers ask."
      related={[
        "/features/scheduling",
        "/features/inbox",
        "/features/link-in-bio",
        "/features/analytics",
      ]}
      final={{
        title: "Give it one evening.",
        rest: "Get the week back.",
        lead: "Connect your accounts, write five posts and go back to the shop. Seven days free, no card.",
      }}
    >
      <Section>
        <Heading title="Three people. One plan." rest="Nobody pays for a seat." />
        <ul className="mt-10 grid gap-3 md:grid-cols-3">
          {people.map(([who, title, text]) => {
            return (
              <li key={who} className="flex flex-col rounded-3xl bg-mist p-7 sm:min-h-72 sm:p-8">
                <p className="flex justify-between font-medium text-slate">
                  {who} <span className="text-azure">$0</span>
                </p>
                <h3 className="mt-auto pt-10 text-[1.75rem] heading">{title}</h3>
                <p className="mt-2.5 leading-relaxed text-pretty text-slate">{text}</p>
              </li>
            );
          })}
        </ul>
        <p className="mt-8 leading-relaxed text-pretty text-slate">
          Comparing options? See Zilfu next to{" "}
          <Link to="/vs/buffer" className={link}>
            Buffer
          </Link>
          ,{" "}
          <Link to="/vs/later" className={link}>
            Later
          </Link>{" "}
          and{" "}
          <Link to="/vs/metricool" className={link}>
            Metricool
          </Link>
          . Managing social for clients? See{" "}
          <Link to="/for/agencies" className={link}>
            Zilfu for agencies
          </Link>
          .
        </p>
      </Section>
    </FeaturePage>
  );
}
