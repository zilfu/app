import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Note, Paper, PostRow } from "~/components/ui/mock";
import { NetworkTile } from "~/components/ui/network-icon";
import { networks } from "~/data/networks";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "noon" };

const pageTitle = "Social Media Scheduling with Recurring Slots and a Smart Queue | Zilfu";

const description =
  "Set your posting times once, write the week in one sitting and Zilfu posts it on time across eight networks, in your timezone, while you get on with your day.";

const faq = [
  {
    question: "Does Zilfu support recurring schedules?",
    answer:
      "Yes. Pick the days and times you want to post and they repeat every week. New posts drop into the next free one with a click, so you never open a date picker for a routine post.",
  },
  {
    question: "How does the Smart Queue work?",
    answer:
      "It lists your next nine open slots from your weekly schedule and skips any that already have a post, so nothing is double-booked. Pick one straight from the composer.",
  },
  {
    question: "Can I still pick an exact date and time?",
    answer:
      "Yes. Launches and announcements can go out at any minute you choose, or right now with Publish now. Slots are there for the routine, not to box you in.",
  },
  {
    question: "Which timezone do posts go out in?",
    answer:
      "Your organization's timezone. Slots, the queue and the calendar all use it, so 9:00 means 9:00 where your audience is. The owner can change it in organization settings.",
  },
  {
    question: "Which networks can I schedule to?",
    answer:
      "Instagram, TikTok, YouTube, Facebook, LinkedIn, Pinterest, Threads and X. Write once, pick the accounts, and each network's own settings and limits are applied when the post goes out.",
  },
  {
    question: "What happens if a scheduled post fails?",
    answer:
      "You get an email, and the post is flagged in the calendar, feed and table views. Fix the cause and retry it with one click.",
  },
  {
    question: "Can I schedule a comment with my post?",
    answer:
      "Yes. Add a first comment in the composer and choose when it follows, from 5 minutes to 2 hours after the post. It's skipped if the post never goes out. Available on Instagram, Facebook, LinkedIn and Threads.",
  },
  {
    question: "Is there a limit on how many posts I can schedule?",
    answer:
      "No. Every plan includes unlimited posts. Your plan sets how many social accounts you connect, not how much you publish.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/scheduling",
    crumbs: [{ name: "Scheduling", path: "/features/scheduling" }],
    faq,
  });
}

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="Write the week on Monday."
          rest="Take the rest of it off."
          lead="Set your posting times once and fill them in one sitting. Zilfu publishes to all eight networks, on time, in your timezone, whether you're at your desk or not."
        >
          <Window name="calendar-grid" hour="day" className="h-96 sm:h-[42rem]">
            <Note className="absolute bottom-6 left-4 sm:bottom-10 sm:left-6">
              Posted Tuesday, 8:30. You were asleep.
            </Note>
          </Window>
        </Hero>
      }
      blocks={[
        {
          title: "Decide your times once. Never again.",
          body: "Pick the days and hours you want to post. They repeat every week, and each new post drops into the next free one with a click.",
          points: [
            "The Smart Queue shows your next nine open slots",
            "Slots that already have a post are skipped",
            "Pick an exact minute when it's a launch",
          ],
          visual: <Window name="slots" hour="dawn" shotClassName="sm:w-[108%] sm:max-w-none" />,
        },
        {
          title: "Eight networks. One time through.",
          body: "Write it once, tick the accounts, fix the odd line for the odd network. Zilfu checks each one's limits before it lets you schedule, so nothing bounces at 9 in the morning.",
          points: [
            "Each account gets its own copy to edit",
            "TikTok privacy, Pinterest boards and the rest, set per network",
          ],
          visual: (
            <Window name="compose" hour="noon">
              <div className="absolute right-4 bottom-4 flex gap-1.5 sm:right-6 sm:bottom-6">
                {networks.slice(0, 6).map((network) => {
                  return (
                    <NetworkTile key={network.key} name={network.key} className="shadow-float" />
                  );
                })}
              </div>
            </Window>
          ),
        },
        {
          title: "The launch slipped. Drag it to Friday.",
          body: "Move one post and leave the rest where they are. If a network refuses a post, you get an email and a retry button, so you don't find out from the gap in your feed.",
          link: { label: "Add a first comment to the post", to: "/features/first-comment" },
          visual: (
            <Stage hour="dusk" className="grid h-88 place-items-center p-6 sm:h-[30rem]">
              <div className="grid w-full max-w-md gap-3">
                <PostRow
                  photo="heart"
                  text="The winter blend is here"
                  time="Tue 8:30"
                  on={["instagram", "facebook"]}
                  state="posted"
                />
                <Paper className="rounded-2xl border-2 border-dashed border-white/70 bg-white/20 p-5 text-center font-medium text-white shadow-none ring-0">
                  Thursday, 9:00 is free again
                </Paper>
                <PostRow
                  photo="stack"
                  text="First bake of the new oven"
                  time="Fri 9:00"
                  on={["tiktok", "instagram", "threads"]}
                  className="rotate-2 shadow-lift"
                />
                <PostRow
                  photo="cafe"
                  text="Saturday cupping, 11am"
                  time="Sat 10:00"
                  on={["facebook"]}
                  state="approved"
                />
              </div>
            </Stage>
          ),
        },
      ]}
      swaps={{
        title: "Six small jobs.",
        rest: "None of them yours now.",
        rows: [
          ["Setting an alarm so you remember to post.", "Write the whole week in one sitting."],
          ["Chasing a yes, then posting by hand.", "Their yes comes through. The post goes out."],
          ["Picking a date for every post.", "Drop it into the next free slot."],
          ["Pasting one post into seven apps.", "Send it everywhere at once."],
          ["Rebuilding the week around one delay.", "Drag one post to Friday."],
          ["Coming back an hour later to drop the link.", "The link follows as a first comment."],
        ],
      }}
      faq={faq}
      faqTitle="Before you plan the week."
      related={[
        "/features/approvals",
        "/features/first-comment",
        "/features/multiple-accounts",
        "/features/ai-assistant",
      ]}
      final={{
        title: "Give it one Monday.",
        rest: "See how Thursday feels.",
        lead: "Fill next week in one sitting and watch it post itself. Seven days free, and we don't ask for a card.",
      }}
    />
  );
}
