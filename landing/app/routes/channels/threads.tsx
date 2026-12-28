import { ChannelPage } from "~/components/page/channel-page";
import { Stage } from "~/components/page/feature-page";
import { ThreadsFeed } from "~/components/page/feeds";
import { Window } from "~/components/page/visuals";
import { Paper } from "~/components/ui/mock";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "dusk" };

const pageTitle = "Threads Scheduler: Schedule Threads Posts, Photos and Carousels | Zilfu";

const description =
  "Plan a week of Threads posts in one sitting. Zilfu posts them on time with your topic tag and first reply, and shows the views, likes and reposts each one earned.";

const faq = [
  {
    question: "Do I need a special Threads account?",
    answer:
      "No. Any Threads account works. You connect through Threads' official login, so Zilfu never sees your password, and you can remove access from your Threads settings at any time.",
  },
  {
    question: "What kinds of Threads posts can I schedule?",
    answer:
      "Text posts up to 500 characters, a photo, a video, or a carousel of several photos and videos. Each one publishes on its own at the time you pick.",
  },
  {
    question: "How long can a Threads video be?",
    answer: "Up to 5 minutes and 1 GB, the longest that Threads accepts.",
  },
  {
    question: "Can I add a topic tag?",
    answer:
      "Yes. Add one topic tag to any post and it goes out with it, so the post shows up for people following that topic.",
  },
  {
    question: "Can I schedule a first reply?",
    answer:
      "Yes. Add a first comment and Zilfu posts it as a reply under your post. It's a good home for a link or the details that don't fit.",
  },
  {
    question: "How many Threads accounts can I connect?",
    answer:
      "Pro includes 10 social accounts, Growth 30, Business 100 and Scale 300, across every workspace you own. Give each brand or client its own workspace and switch in one click.",
  },
  {
    question: "Does Zilfu include Threads analytics?",
    answer:
      "Yes. Views, likes, replies, reposts, quotes and shares for every post, plus follower growth, refreshed every four hours.",
  },
  {
    question: "Can I change a post after scheduling it?",
    answer:
      "Yes. Edit the text, swap the media, change the topic, move the time or cancel it, right up until it posts.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/channels/threads",
    crumbs: [{ name: "Threads", path: "/channels/threads" }],
    faq,
  });
}

const topics = ["Coffee", "Small business", "Milan", "Baking", "Design"];

function Topics() {
  return (
    <Stage hour="day" className="grid h-88 place-items-center p-6 sm:h-[30rem]">
      <div className="w-full max-w-md text-left">
        <Paper className="rounded-3xl p-6">
          <p className="font-semibold tight">
            junipercoffee <span className="text-azure">› Coffee</span>
          </p>
          <p className="mt-2 text-2xl leading-snug font-medium tight text-pretty">
            Unpopular opinion: the second coffee is the good one.
          </p>
        </Paper>
        <p className="mt-4 flex flex-wrap gap-2">
          {topics.map((topic, index) => {
            return (
              <span
                key={topic}
                className={`rounded-full px-4.5 py-2.5 text-lg font-medium tight shadow-float ${index === 0 ? "bg-azure text-white" : "bg-white"}`}
              >
                {topic}
              </span>
            );
          })}
        </p>
      </div>
    </Stage>
  );
}

export default function Page() {
  return (
    <ChannelPage
      on="threads"
      title={"Schedule your Threads posts."}
      rest={"Think on Monday, talk all week."}
      lead={
        "Good lines arrive in batches. Write them down when they come and let Zilfu post one a day, with your topic tag and your link in the first reply."
      }
      picture={<ThreadsFeed />}
      blocks={[
        {
          title: "Be found by people who don't follow you yet.",
          body: "Add a topic tag and the post shows up for people who follow that topic. It's one field, and it goes out with the post.",
          points: ["Text, photos, video and carousels", "Works with any Threads account"],
          visual: <Topics />,
        },
        {
          title: "The link goes underneath.",
          body: "Write the reply with the post. Zilfu adds it by itself, 5 minutes to 2 hours later, so the thought comes first and the shop comes second.",
          link: { label: "First comment", to: "/features/first-comment" },
          visual: <Window name="compose" hour="noon" />,
        },
        {
          title: "They replied. Say something back.",
          body: "Threads replies land in the same inbox as your Instagram and Facebook comments. Answer them in one go.",
          link: { label: "Social inbox", to: "/features/inbox" },
          visual: <Window name="inbox" hour="dawn" shotClassName="sm:mx-auto sm:w-[80%]" />,
        },
      ]}
      limits={[
        ["500", "Characters in a post"],
        ["5 min", "A video, up to 1 GB"],
        ["1", "Topic tag on a post"],
        ["5 min", "Shortest wait for the first reply"],
      ]}
      honest={
        "Those are Threads' own limits. The composer counts as you type, so a post that is too long never gets as far as the queue."
      }
      faq={faq}
      related={[
        "/features/first-comment",
        "/features/inbox",
        "/features/scheduling",
        "/features/analytics",
      ]}
      final={{
        title: "Seven thoughts.",
        rest: "Seven days.",
        lead: "Connect Threads and queue the week tonight. Seven days free, no card.",
      }}
    />
  );
}
