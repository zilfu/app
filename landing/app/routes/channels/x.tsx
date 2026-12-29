import { ChannelPage } from "~/components/page/channel-page";
import { Stage } from "~/components/page/feature-page";
import { XFeed } from "~/components/page/feeds";
import { Window } from "~/components/page/visuals";
import { Paper } from "~/components/ui/mock";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "night" };

const pageTitle = "X Scheduler: Schedule Posts, Images and Video on X | Zilfu";

const description =
  "Plan a week of X posts in one sitting. Zilfu publishes them on time with your images and video, counts characters the way X does, and shows how each post did.";

const faq = [
  {
    question: "Do I need X Premium?",
    answer:
      "No. Zilfu publishes standard posts of up to 280 characters, on any X account, Premium or not.",
  },
  {
    question: "What kinds of X posts can I schedule?",
    answer:
      "Text posts, posts with images, and posts with a video. Each one publishes on its own at the time you pick.",
  },
  {
    question: "How long can a video on X be?",
    answer: "Up to 20 minutes and 1 GB. One video per post, with your text.",
  },
  {
    question: "How are characters counted?",
    answer:
      "The way X counts them. Emoji count as two characters, so the counter in Zilfu matches what X will accept and nothing gets refused at posting time.",
  },
  {
    question: "How many X accounts can I connect?",
    answer:
      "Pro includes 10 social accounts, Growth 30, Business 100 and Scale 300, across every workspace you own. Give each brand or client its own workspace and switch in one click.",
  },
  {
    question: "Does Zilfu include X analytics?",
    answer:
      "Yes. Impressions, likes, replies, reposts, quotes and bookmarks for every post, plus follower growth, refreshed every four hours.",
  },
  {
    question: "Is it safe to connect X?",
    answer:
      "Yes. You connect through X's official login, so Zilfu never sees your password, and you can remove access from your X settings at any time.",
  },
  {
    question: "Can I change a post after scheduling it?",
    answer:
      "Yes. Edit the text, swap the media, move the time or cancel it, right up until it posts.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/channels/x",
    crumbs: [{ name: "X", path: "/channels/x" }],
    faq,
  });
}

function Counter() {
  return (
    <Stage hour="noon" className="grid h-80 grid-cols-1 place-items-center p-6 sm:h-[28rem]">
      <Paper className="w-full max-w-md rounded-3xl p-6 text-left sm:p-8">
        <p className="text-2xl leading-snug font-medium tight text-pretty sm:text-3xl">
          New beans on Friday <span className="rounded-lg bg-air px-1">☕</span>
        </p>
        <p className="mt-10 flex items-end justify-between border-t border-line pt-5">
          <span className="text-slate">
            Letters and spaces, 20
            <br />
            One emoji, 2
          </span>
          <span className="text-3xl heading whitespace-nowrap tabular-nums sm:text-4xl">
            22 / 280
          </span>
        </p>
      </Paper>
    </Stage>
  );
}

export default function Page() {
  return (
    <ChannelPage
      on="x"
      title={"Schedule your posts on X."}
      rest={"Have the take. Skip the clock."}
      lead={
        "Write a week of posts in one sitting and let Zilfu publish them on time, with your pictures and video, counted exactly the way X counts."
      }
      picture={<XFeed />}
      blocks={[
        {
          title: "Nothing refused at posting time.",
          body: "An emoji counts as two characters on X. Count it as one and the post fails at 9 in the morning. Our counter matches X's own, so what you schedule is what goes out.",
          points: ["No X Premium needed", "Pictures and video upload straight to X"],
          visual: <Counter />,
        },
        {
          title: "Say it once. Reach the other seven.",
          body: "The same post can go to Threads and LinkedIn too, each with its own version. Tick the accounts and change the line that needs changing.",
          link: { label: "Multiple accounts", to: "/features/multiple-accounts" },
          visual: <Window name="compose" hour="dusk" />,
        },
        {
          title: "Find the ones people kept.",
          body: "Impressions, likes, replies, reposts, quotes and bookmarks for every post. A bookmark means somebody wants it again, so write another one.",
          link: { label: "Analytics", to: "/features/analytics" },
          visual: <Window name="analytics" hour="day" />,
        },
      ]}
      limits={[
        ["280", "Characters in a post, on any account"],
        ["20 min", "A video, up to 1 GB"],
        ["1", "Video in a post, with your text"],
        ["4 h", "Between refreshes of your numbers"],
      ]}
      honest={
        "We publish standard posts of up to 280 characters, whether or not the account has Premium."
      }
      faq={faq}
      related={[
        "/features/scheduling",
        "/features/ai-assistant",
        "/features/multiple-accounts",
        "/features/analytics",
      ]}
      final={{
        title: "Your best take",
        rest: "is due at 9.",
        lead: "Connect X and line up the week. Seven days free, no card.",
      }}
    />
  );
}
