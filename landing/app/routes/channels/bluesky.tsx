import { Bookmark, Heart, Repeat2 } from "lucide-react";
import { ChannelPage } from "~/components/page/channel-page";
import { Stage } from "~/components/page/feature-page";
import { BlueskyFeed } from "~/components/page/feeds";
import { Window } from "~/components/page/visuals";
import { Paper } from "~/components/ui/mock";
import { Photo } from "~/components/ui/shot";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "sky" };

const pageTitle = "Bluesky Scheduler: Schedule Posts, Images and Video | Zilfu";

const description =
  "Plan a week of Bluesky posts in one sitting. Zilfu publishes them on time with your images, video and link cards, then shows which ones people liked and saved.";

const faq = [
  {
    question: "Which Bluesky accounts can I connect?",
    answer:
      "Any account that signs in at bsky.social, including one that uses your own domain as its name. Accounts on independently run servers can't connect yet.",
  },
  {
    question: "What kinds of Bluesky posts can I schedule?",
    answer:
      "Text posts, posts with up to 10 images, and posts with one video. Each one publishes on its own at the time you pick.",
  },
  {
    question: "Do links get a preview card?",
    answer:
      "Yes. When a post is only text with a link, Zilfu adds the card with the page's title, description and picture. Links, mentions and hashtags in your text can be clicked too.",
  },
  {
    question: "How long can a Bluesky video be?",
    answer: "Up to 10 minutes and 300 MB. One video per post, with your text.",
  },
  {
    question: "Can I schedule a first reply?",
    answer:
      "Yes. Add a first comment and Zilfu posts it as a reply under your post, 5 minutes to 2 hours later. It can have up to 300 characters.",
  },
  {
    question: "Does Zilfu include Bluesky analytics?",
    answer:
      "Yes. Likes, replies, reposts, quotes and bookmarks for every post, plus your followers over time, refreshed every four hours. Zilfu doesn't show Bluesky views.",
  },
  {
    question: "Can I answer Bluesky replies in Zilfu?",
    answer:
      "Not yet. You see how many replies a post got, but you read and answer them on Bluesky. The inbox covers Instagram, Facebook and Threads.",
  },
  {
    question: "Is it safe to connect Bluesky?",
    answer:
      "Yes. You sign in on Bluesky's own page, so there is no app password to make and Zilfu never sees yours. Zilfu can publish posts and upload files, and nothing else.",
  },
  {
    question: "How many Bluesky accounts can I connect?",
    answer:
      "Pro includes 10 social accounts, Growth 30, Business 100 and Scale 300, across every workspace you own. Give each brand or client its own workspace and switch in one click.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/channels/bluesky",
    crumbs: [{ name: "Bluesky", path: "/channels/bluesky" }],
    faq,
  });
}

function LinkCard() {
  return (
    <Stage tone="navy" className="grid h-120 grid-cols-1 place-items-center p-6 sm:h-[32rem]">
      <Paper className="w-full max-w-md rounded-3xl p-5 text-left sm:p-6">
        <p className="text-xl leading-snug font-medium tight">
          We wrote down where the four dollars go.{" "}
          <span className="text-azure">juniper.example/journal/4</span>{" "}
          <span className="text-azure">#coffee</span>
        </p>
        <div className="mt-4 overflow-hidden rounded-2xl border border-line">
          <Photo name="espresso" className="aspect-2/1 w-full" />
          <div className="px-4 py-3.5">
            <p className="text-lg font-semibold tight">Where your $4 goes</p>
            <p className="mt-0.5 leading-snug text-slate">Beans, rent, people, and what is left.</p>
            <p className="mt-2 text-sm text-slate">juniper.example</p>
          </div>
        </div>
      </Paper>
    </Stage>
  );
}

const results = [
  {
    photo: "rosetta",
    text: "Ten cups, ten regulars. Guess which one is decaf.",
    counts: [640, 112, 87],
  },
  { photo: "espresso", text: "We wrote down where the four dollars go.", counts: [318, 41, 26] },
  { photo: "iced", text: "Cold brew is back. Three jars left.", counts: [96, 8, 5] },
];

function Results() {
  return (
    <Stage tone="sky" className="grid h-120 grid-cols-1 place-items-center p-6 sm:h-[30rem]">
      <Paper className="w-full max-w-lg rounded-3xl p-5 text-left sm:p-7">
        <p className="flex items-baseline justify-between gap-4">
          <span className="text-xl font-semibold tight">Last week on Bluesky</span>
          <span className="text-slate max-sm:hidden">3 posts</span>
        </p>
        <ul className="mt-4 divide-y divide-line">
          {results.map(({ photo, text, counts }) => {
            return (
              <li key={photo} className="flex items-center gap-3.5 py-4 last:pb-0 sm:gap-4">
                <Photo name={photo} className="size-16 shrink-0 rounded-xl" />
                <div className="min-w-0">
                  <p className="leading-snug font-medium tight text-pretty">{text}</p>
                  <p className="mt-2 flex gap-3.5 text-slate tabular-nums sm:gap-5 [&_svg]:size-4.5 [&>span]:flex [&>span]:items-center [&>span]:gap-1.5">
                    <span>
                      <Heart aria-label="Likes" /> {counts[0]}
                    </span>
                    <span>
                      <Repeat2 aria-label="Reposts" /> {counts[1]}
                    </span>
                    <span>
                      <Bookmark aria-label="Bookmarks" /> {counts[2]}
                    </span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </Paper>
    </Stage>
  );
}

export default function Page() {
  return (
    <ChannelPage
      on="bluesky"
      title={"Schedule your Bluesky posts."}
      rest={"Be there when they look."}
      lead={
        "The Following feed on Bluesky shows the newest post first, so a good line at the wrong hour is gone by lunch. Write the week in one sitting and Zilfu posts each one when your people are around."
      }
      picture={<BlueskyFeed />}
      blocks={[
        {
          title: "A link people want to press.",
          body: "Paste the address and Zilfu builds the card: the title, the description and the picture. Your hashtags and mentions work too, as if you had typed them in Bluesky.",
          points: ["Up to 10 images, or one video", "No app password to create"],
          visual: <LinkCard />,
        },
        {
          title: "On X and Bluesky? Write it once.",
          body: "X counts an emoji as two characters and Bluesky counts it as one. The composer counts each network by its own rules, and lets you change one version without touching the other.",
          link: { label: "Multiple accounts", to: "/features/multiple-accounts" },
          visual: <Window name="compose-bluesky" tone="cobalt" />,
        },
        {
          title: "Say the rest underneath.",
          body: "Three hundred characters go quickly. Write the reply with the post and Zilfu adds it by itself, 5 minutes to 2 hours later.",
          link: { label: "First comment", to: "/features/first-comment" },
          visual: <Window name="compose-comment" tone="azure" />,
        },
        {
          title: "Which line did they save?",
          body: "Likes, replies, reposts, quotes and bookmarks for every post, and your followers day by day. A bookmark means somebody wants it again, so write the next one like it.",
          link: { label: "Analytics", to: "/features/analytics" },
          visual: <Results />,
        },
      ]}
      limits={[
        ["300", "Characters in a post. An emoji is one"],
        ["10", "Images in a post"],
        ["10 min", "A video, up to 300 MB"],
        ["5 min", "Shortest wait for the first reply"],
      ]}
      honest={
        "Zilfu counts the replies to every post, but you read and answer them on Bluesky. View counts stay there too."
      }
      faq={faq}
      related={[
        "/features/first-comment",
        "/features/scheduling",
        "/features/analytics",
        "/features/multiple-accounts",
      ]}
      final={{
        title: "A week of good lines.",
        rest: "Each one on time.",
        lead: "Connect Bluesky and queue the week tonight. Seven days free, no card.",
      }}
    />
  );
}
