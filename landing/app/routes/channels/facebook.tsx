import { ChannelPage } from "~/components/page/channel-page";
import { FacebookFeed } from "~/components/page/feeds";
import { Window } from "~/components/page/visuals";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "noon" };

const pageTitle = "Facebook Scheduler: Schedule Page Posts, Reels and Stories | Zilfu";

const description =
  "Plan a month of Facebook Page posts in one sitting. Zilfu publishes photos, albums, Reels and Stories on time, adds your first comment and shows you what's working.";

const faq = [
  {
    question: "Do I need a business account?",
    answer:
      "No. A personal Facebook account that manages at least one Page is enough, and Pages held in a Meta business portfolio work too. You don't need to use Meta Business Suite.",
  },
  {
    question: "Can I post to my personal profile or a group?",
    answer:
      "No. Facebook only lets apps publish to Pages, so Zilfu posts to the Pages you manage, not to personal profiles or groups.",
  },
  {
    question: "What kinds of Facebook posts can I schedule?",
    answer:
      "Text posts, a single photo, several photos in one post, Reels, and Page Stories. Each one publishes on its own at the time you pick.",
  },
  {
    question: "Can I schedule Facebook Stories?",
    answer:
      "Yes, on the Pages you manage. Add one image or a video of up to 60 seconds, choose Story, and it publishes on its own. Stickers such as links, polls and music only exist in the Facebook app.",
  },
  {
    question: "How many Facebook Pages can I connect?",
    answer:
      "Pro includes 10 social accounts, Growth 30, Business 100 and Scale 300, across every workspace you own. Each Page counts as one account, and you choose which Pages each post goes to.",
  },
  {
    question: "How long can a Facebook video be?",
    answer: "Up to 20 minutes and 1 GB. A video in a Story can be up to 60 seconds.",
  },
  {
    question: "Does Zilfu include Facebook analytics?",
    answer:
      "Yes. Reach, reactions, comments, shares and clicks for every post, plus follower growth for the Page, refreshed every four hours.",
  },
  {
    question: "Is it safe to connect Facebook?",
    answer:
      "Yes. You connect through Facebook's official login, so Zilfu never sees your password, and you can remove access from your Facebook settings at any time.",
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
    path: "/channels/facebook",
    crumbs: [{ name: "Facebook", path: "/channels/facebook" }],
    faq,
  });
}

export default function Page() {
  return (
    <ChannelPage
      on="facebook"
      title={"Schedule your Facebook Page."}
      rest={"Stories and Reels too."}
      lead={
        "Plan a month in one sitting. Photos, albums, Reels and Page Stories go out on time, with the link in the first comment and the comments back in one inbox."
      }
      picture={<FacebookFeed />}
      blocks={[
        {
          title: "Every Page you run. One list.",
          body: "Sign in once, tick the Pages you want and leave the rest. Pages in a business portfolio work too, and you never have to open Meta Business Suite.",
          points: ["Each Page counts as one account", "Post to one Page or to all of them"],
          link: { label: "Multiple accounts", to: "/features/multiple-accounts" },
          visual: <Window name="accounts" hour="dawn" />,
        },
        {
          title: "The regulars ask in the comments. Answer them.",
          body: "\"Are you open Monday?\" lands in your Zilfu inbox next to Instagram's and Threads'. Reply from there, as the Page.",
          link: { label: "Social inbox", to: "/features/inbox" },
          visual: <Window name="inbox" hour="day" shotClassName="sm:mx-auto sm:w-[80%]" />,
        },
        {
          title: "Know which posts people saw.",
          body: "Reach, reactions, comments, shares and clicks for every post, plus Page followers, refreshed every four hours.",
          link: { label: "Analytics", to: "/features/analytics" },
          visual: <Window name="analytics" hour="dusk" />,
        },
      ]}
      limits={[
        ["20 min", "A video, up to 1 GB"],
        ["60 sec", "A video in a Story"],
        ["Any", "Number of Pages, up to your plan's accounts"],
        ["5 min", "Shortest wait for the first comment"],
      ]}
      honest={
        "Facebook lets apps publish to Pages only, so not to your personal profile or to groups. Story stickers such as links, polls and music only exist in its own app."
      }
      faq={faq}
      related={[
        "/features/first-comment",
        "/features/inbox",
        "/features/approvals",
        "/features/analytics",
      ]}
      final={{
        title: "The Page looks after itself.",
        rest: "You look after the shop.",
        lead: "Connect your Page and plan the month. Seven days free, no card.",
      }}
    />
  );
}
