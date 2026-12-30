import { cn } from "@zilfu/design/utils";
import { ChannelPage } from "~/components/page/channel-page";
import { Stage } from "~/components/page/feature-page";
import { YouTubeFeed } from "~/components/page/feeds";
import { Window } from "~/components/page/visuals";
import { Paper } from "~/components/ui/mock";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "cobalt" };

const pageTitle = "YouTube Scheduler: Schedule Videos and Shorts | Zilfu";

const description =
  "Plan a month of YouTube videos and Shorts in one sitting. Zilfu uploads each one on time with your title, description and privacy, and shows how it did.";

const faq = [
  {
    question: "Do I need a special YouTube account?",
    answer:
      "No, only a Google account that already has a YouTube channel. You connect through Google's official sign-in, so Zilfu never sees your password, and you can remove access from your Google account at any time.",
  },
  {
    question: "Does Zilfu upload to YouTube automatically?",
    answer:
      "Yes. At the time you pick, Zilfu uploads the video to your channel with its title, description and privacy. There's nothing to finish on YouTube.",
  },
  {
    question: "Can I schedule YouTube Shorts?",
    answer:
      "Yes, the same way as any other video. YouTube decides what becomes a Short, from the shape and the length of the video.",
  },
  {
    question: "How long can my videos be?",
    answer: "Up to 15 minutes and 1 GB. One video per post.",
  },
  {
    question: "Will my video be public?",
    answer:
      "When you say so. Choose Public, Unlisted or Private for every video. It starts as Private, so nothing goes public by accident.",
  },
  {
    question: "Can I add a thumbnail, tags or a playlist?",
    answer:
      "Not from Zilfu yet. Add them in YouTube Studio once the video is up. The title, the description, the privacy and the made for kids setting go out with the video.",
  },
  {
    question: "Does Zilfu include YouTube analytics?",
    answer:
      "Yes. Views, likes and comments for every video, plus subscribers over time, refreshed every four hours. Watch time stays in YouTube Studio.",
  },
  {
    question: "How many YouTube channels can I connect?",
    answer:
      "Pro includes 10 social accounts, Growth 30, Business 100 and Scale 300, across every workspace you own. Give each brand or client its own workspace and switch in one click.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/channels/youtube",
    crumbs: [{ name: "YouTube", path: "/channels/youtube" }],
    faq,
  });
}

function Settings() {
  return (
    <Stage tone="sky" className="grid h-104 grid-cols-1 place-items-center p-6 sm:h-[30rem]">
      <Paper className="w-full max-w-md rounded-3xl p-6 text-left sm:p-8">
        <p className="text-slate">Video title</p>
        <p className="mt-1.5 text-xl leading-snug font-semibold tight sm:text-2xl">
          Dial in any grinder in four minutes
        </p>
        <p className="mt-1.5 text-sm text-slate tabular-nums">35 / 100</p>
        <div className="mt-6 grid gap-5 border-t border-line pt-5 text-lg font-medium tight">
          <div>
            <p>Who can watch</p>
            <p className="mt-2.5 grid grid-cols-3 gap-1 rounded-2xl bg-mist p-1 text-center text-base">
              {["Public", "Unlisted", "Private"].map((option, index) => {
                return (
                  <span
                    key={option}
                    className={cn("rounded-xl py-2", index === 0 && "bg-ink text-white")}
                  >
                    {option}
                  </span>
                );
              })}
            </p>
          </div>
          <p className="flex items-center justify-between">
            Made for kids <span className="rounded-full bg-mist px-4 py-1.5 text-base">No</span>
          </p>
        </div>
      </Paper>
    </Stage>
  );
}

export default function Page() {
  return (
    <ChannelPage
      on="youtube"
      title={"Schedule your YouTube videos."}
      rest={"Go home before the upload."}
      lead={
        "Finish the edit, hand over the file and pick the day. Zilfu uploads every video and Short to your channel on time, with the title, description and privacy you chose."
      }
      picture={<YouTubeFeed />}
      blocks={[
        {
          title: "Four videos done. Four weeks covered.",
          body: "A channel grows on the weeks you'd rather skip. Film in batches, line the videos up on the calendar and let the busy week look like every other one.",
          points: [
            "Videos and Shorts, up to 15 minutes",
            "Move or cancel any of them until it goes up",
          ],
          link: { label: "How scheduling works", to: "/features/scheduling" },
          visual: <Window name="calendar-grid" tone="navy" />,
        },
        {
          title: "Nothing goes public by accident.",
          body: "Write the title and the description while the edit is still fresh. Then choose who can watch. Every video starts as private and stays that way until you say public.",
          visual: <Settings />,
        },
        {
          title: "Which one brought the subscribers?",
          body: "Views, likes and comments for every video, and your subscribers day by day. See which one people liked best, then make the next one like it.",
          link: { label: "Analytics", to: "/features/analytics" },
          visual: <Window name="analytics" tone="azure" />,
        },
      ]}
      limits={[
        ["15 min", "A video, up to 1 GB"],
        ["100", "Characters in a title"],
        ["5,000", "Characters in a description"],
        ["4 h", "Between refreshes of your numbers"],
      ]}
      honest={
        "YouTube decides which videos become Shorts. Thumbnails, tags and playlists stay in YouTube Studio for now."
      }
      faq={faq}
      related={[
        "/features/scheduling",
        "/features/multiple-accounts",
        "/features/analytics",
        "/features/approvals",
      ]}
      final={{
        title: "Film once this month.",
        rest: "Show up every week.",
        lead: "Connect your channel and line up the next four. Seven days free, no card.",
      }}
    />
  );
}
