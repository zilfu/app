import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Bubble, Note, Paper } from "~/components/ui/mock";
import { NetworkIcon } from "~/components/ui/network-icon";
import type { NetworkKey } from "~/data/networks";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "azure" };

const pageTitle = "Social Inbox for Instagram, Facebook and Threads Comments | Zilfu";

const description =
  "Every comment from Threads, Instagram and Facebook in one inbox, next to the calendar you schedule from. Answer buying questions while they still matter. Every plan.";

const faq = [
  {
    question: "Which networks does the inbox cover?",
    answer:
      "Threads, Instagram and Facebook. Comments on those accounts' posts arrive in the inbox and can be answered from it. X, LinkedIn, TikTok, YouTube, Pinterest and Bluesky aren't covered yet, though you can still schedule to all nine.",
  },
  {
    question: "Does it include direct messages?",
    answer:
      "No. The inbox handles public comments on your posts. Everything in it is already public on the platform, and every reply you send is public too.",
  },
  {
    question: "Is the inbox included in every plan?",
    answer:
      "Yes. Every plan includes the inbox, unlimited posts and unlimited teammates. Higher plans connect more accounts; there's no inbox add-on.",
  },
  {
    question: "How quickly do comments show up?",
    answer:
      "On their own, without refreshing. New conversations land at the top of Needs reply, and an archived one reopens there if the person writes again.",
  },
  {
    question: "Who on my team can reply?",
    answer:
      "Anyone who can edit posts. Replies post publicly from the connected account, under the right comment, as if you'd opened the app yourself.",
  },
  {
    question: "Can an AI assistant answer comments for me?",
    answer:
      "Yes. Connect Claude, ChatGPT or another assistant, and it can list the comments that need a reply, suggest answers and send them. You need permission to publish. Ask it to show you each reply first, because it goes out right away.",
  },
  {
    question: "What happens if a reply fails to publish?",
    answer:
      "It's marked as not published with the reason and a Retry button, and whoever wrote it gets an email, so a failure never goes unnoticed.",
  },
  {
    question: "Can I reply to comments on posts I didn't schedule in Zilfu?",
    answer:
      "Yes. The inbox reads comments on your published posts from the connected account, whether or not they were scheduled here.",
  },
  {
    question: "Do I need to reconnect my accounts?",
    answer:
      "Only if you connected them before comment access existed. The Accounts page tells you if so, and reconnecting takes a few seconds and costs nothing against your plan.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/inbox",
    crumbs: [{ name: "Social inbox", path: "/features/inbox" }],
    faq,
  });
}

const waiting: { name: string; on: NetworkKey; text: string; ago: string; look: string }[] = [
  {
    name: "Giulia",
    on: "instagram",
    text: "Do you ship the winter blend?",
    ago: "4m",
    look: "sm:-translate-x-10",
  },
  {
    name: "Tom",
    on: "facebook",
    text: "Are you open on Monday? Want to pick up an order.",
    ago: "22m",
    look: "sm:translate-x-8",
  },
  {
    name: "Ines",
    on: "threads",
    text: "Which grinder is that? Asking for my kitchen",
    ago: "1h",
    look: "sm:-translate-x-4",
  },
  {
    name: "Marco",
    on: "instagram",
    text: "Is Saturday's cupping for beginners too?",
    ago: "3h",
    look: "sm:translate-x-12",
  },
];

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="Your next customer"
          rest="is in the comments."
          lead={
            '"Do you ship here?" is a sale with a short life. Zilfu puts every Instagram, Facebook and Threads comment in one inbox, so you answer while they still want it.'
          }
        >
          <Stage tone="azure" className="grid place-items-center px-4 py-14 sm:py-24">
            <ul className="grid w-full max-w-xl gap-3">
              {waiting.map((comment) => {
                return (
                  <li key={comment.name}>
                    <Paper className={`flex items-start gap-3.5 p-4 text-left ${comment.look}`}>
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mist">
                        <NetworkIcon name={comment.on} className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex justify-between text-sm text-slate">
                          {comment.name}
                          <span>{comment.ago}</span>
                        </span>
                        <span className="mt-0.5 block text-lg leading-snug font-medium tight text-pretty">
                          {comment.text}
                        </span>
                      </span>
                    </Paper>
                  </li>
                );
              })}
            </ul>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "Answer it right where you read it.",
          body: "The post they mean is above the comment, and the reply box is below it. Your answer goes out from the right account, under the right comment.",
          points: [
            "Needs reply empties as you work through it",
            "A thread reopens when they write again",
            "Works on posts you didn't schedule here too",
          ],
          visual: <Window name="inbox" tone="sky" />,
        },
        {
          title: "Nobody waits for the person with the login.",
          body: "Anyone on your team who edits posts can reply. If a reply doesn't go through, whoever wrote it gets the reason and a retry button.",
          visual: (
            <Stage
              tone="navy"
              className="grid h-88 grid-cols-1 place-items-center p-6 sm:h-[30rem]"
            >
              <div className="grid w-full max-w-md gap-2.5 text-left">
                <Bubble from="them">
                  Do you ship the winter blend? Asking for my whole office
                </Bubble>
                <Bubble from="you" dark>
                  We do! Orders before noon leave the same day.
                </Bubble>
                <Bubble from="them">Perfect. Two bags, whole bean please.</Bubble>
                <Note className="mt-3 ml-auto">Answered by Leo in 3 minutes</Note>
              </div>
            </Stage>
          ),
        },
      ]}
      swaps={{
        title: "Less scrolling.",
        rest: "More selling.",
        rows: [
          [
            'Finding "do you ship here?" a week too late.',
            "Every comment lands in one queue, the day it's posted.",
          ],
          ["Checking Instagram, then Facebook, then Threads.", "All three, next to your calendar."],
          ["Hunting for which post they mean.", "The post is right there."],
          ["A notifications feed that never ends.", "Needs reply empties as you answer."],
          [
            "Paying for a separate social inbox tool.",
            "Included on every plan, with no seat price.",
          ],
        ],
      }}
      faq={faq}
      faqTitle="Before you open the inbox."
      related={[
        "/features/scheduling",
        "/features/first-comment",
        "/features/team",
        "/features/analytics",
      ]}
      final={{
        title: "Someone asked a question",
        rest: "under your last post.",
        lead: "Connect Instagram, Facebook or Threads and see what's waiting. Seven days free, no card.",
      }}
    />
  );
}
