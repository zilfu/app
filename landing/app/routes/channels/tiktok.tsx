import { ChannelPage } from "~/components/page/channel-page";
import { Stage } from "~/components/page/feature-page";
import { TikTokFeed } from "~/components/page/feeds";
import { Window } from "~/components/page/visuals";
import { Paper } from "~/components/ui/mock";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "night" };

const pageTitle = "TikTok Scheduler: Schedule Videos and Photo Carousels | Zilfu";

const description =
  "Plan a week of TikTok videos and photo carousels in one sitting. Zilfu posts them on time with your privacy, duet and stitch settings, and shows how each one did.";

const faq = [
  {
    question: "Do I need a special TikTok account?",
    answer:
      "No. Any TikTok account you can sign in to works. You connect through TikTok's official login, so Zilfu never sees your password, and you can remove access from your TikTok settings at any time.",
  },
  {
    question: "Does Zilfu post to TikTok automatically?",
    answer:
      "Yes. Videos and photo carousels go straight to your profile at the time you pick. No notification to tap, no draft to finish in the TikTok app.",
  },
  {
    question: "How long can my TikTok videos be?",
    answer:
      "Up to 10 minutes and 1 GB. TikTok gives some accounts a lower limit, of 3 or 5 minutes.",
  },
  {
    question: "Can I set privacy, comments, duets and stitches?",
    answer:
      "Yes, for every post. Pick Public, Friends, Followers or Private, and turn comments, duets and stitches on or off. Duets and stitches apply to videos only.",
  },
  {
    question: "Can I disclose branded or promotional content?",
    answer:
      "Yes. Mark a post as promoting your own brand or as branded content for someone else, and TikTok labels it. TikTok doesn't allow branded content on a private post.",
  },
  {
    question: "How many TikTok accounts can I connect?",
    answer:
      "Pro includes 10 social accounts, Growth 30, Business 100 and Scale 300, across every workspace you own. Give each brand or client its own workspace and switch in one click.",
  },
  {
    question: "Does Zilfu include TikTok analytics?",
    answer:
      "Yes. Views, likes, comments and shares for every post, refreshed every four hours. TikTok doesn't share follower history, so there is no follower chart.",
  },
  {
    question: "Can I change a post after scheduling it?",
    answer:
      "Yes. Edit the caption, swap the media, change the privacy, move the time or cancel it, right up until it posts.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/channels/tiktok",
    crumbs: [{ name: "TikTok", path: "/channels/tiktok" }],
    faq,
  });
}

const switches: [string, boolean][] = [
  ["Comments", true],
  ["Duet", true],
  ["Stitch", false],
  ["Promotes your own brand", true],
];

function Controls() {
  return (
    <Stage hour="noon" className="grid h-96 grid-cols-1 place-items-center p-6 sm:h-[30rem]">
      <Paper className="w-full max-w-md rounded-3xl p-6 text-left text-lg">
        <p className="flex items-center justify-between border-b border-line pb-4 font-medium tight">
          Who can watch
          <span className="rounded-full bg-mist px-3.5 py-1.5 text-base">Public</span>
        </p>
        {switches.map(([label, on]) => {
          return (
            <p key={label} className="flex items-center justify-between pt-4 font-medium tight">
              {label}
              <span
                className={`flex h-7 w-12 rounded-full p-1 ${on ? "justify-end bg-azure" : "bg-line"}`}
              >
                <span className="size-5 rounded-full bg-white shadow-sm" />
              </span>
            </p>
          );
        })}
      </Paper>
    </Stage>
  );
}

export default function Page() {
  return (
    <ChannelPage
      on="tiktok"
      title={"Schedule your TikToks."}
      rest={"Film once, post all week."}
      lead={
        "Batch the filming, plan the week in one sitting and let Zilfu publish each video and photo carousel at its hour, with the privacy, duet and stitch settings you picked."
      }
      picture={<TikTokFeed />}
      blocks={[
        {
          title: "Straight to your profile. Not to your drafts.",
          body: "There's no notification to tap and no draft to finish in the app. Your video goes live at the time you chose, while you're filming the next one.",
          points: [
            "Any TikTok account you can sign in to",
            "Change the caption, the video or the hour until it posts",
          ],
          link: { label: "How scheduling works", to: "/features/scheduling" },
          visual: <Window name="calendar-grid" hour="dusk" />,
        },
        {
          title: "TikTok's own switches. Set per post.",
          body: "Pick who can watch. Turn comments, duets and stitches on or off. Mark a paid partnership before it goes out, so nobody has to remember it after.",
          visual: <Controls />,
        },
        {
          title: "The same video, seven more places.",
          body: "One upload can also go to Instagram, YouTube, Facebook, Threads and the rest, each with its own caption. You filmed it once. Post it everywhere it can work.",
          link: { label: "Multiple accounts", to: "/features/multiple-accounts" },
          visual: <Window name="compose-tiktok" hour="day" />,
        },
      ]}
      limits={[
        ["10 min", "A video, up to 1 GB"],
        ["4", "Audiences: public, friends, followers, private"],
        ["4 h", "Between refreshes of your numbers"],
        ["0", "Drafts to finish by hand"],
      ]}
      honest={
        "TikTok gives some accounts a lower limit, of 3 or 5 minutes. It keeps follower history to itself, so there is no follower chart, and it doesn't allow branded content on a private post."
      }
      faq={faq}
      related={[
        "/features/scheduling",
        "/features/link-in-bio",
        "/features/analytics",
        "/features/approvals",
      ]}
      final={{
        title: "Film on Sunday.",
        rest: "Post till Saturday.",
        lead: "Connect TikTok and line up the week. Seven days free, no card.",
      }}
    />
  );
}
