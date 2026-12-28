import { ChannelPage } from "~/components/page/channel-page";
import { Stage } from "~/components/page/feature-page";
import { LinkedInFeed } from "~/components/page/feeds";
import { Window } from "~/components/page/visuals";
import { Paper } from "~/components/ui/mock";
import { Photo } from "~/components/ui/shot";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "day" };

const pageTitle = "LinkedIn Scheduler: Schedule Posts to Profiles and Pages | Zilfu";

const description =
  "Plan a week of LinkedIn posts for your profile and every company page you manage. Zilfu publishes them on time, builds your link previews and shows how each one did.";

const faq = [
  {
    question: "Can I post to my profile and company pages?",
    answer:
      "Yes, both. When you connect LinkedIn, Zilfu finds your personal profile and every company page you manage in one step. Pick which ones to add, then post to any of them.",
  },
  {
    question: "What kinds of LinkedIn posts can I schedule?",
    answer:
      "Text posts, a single image, several images in one post, video, and document posts, which are the PDF carousels.",
  },
  {
    question: "Can I schedule a LinkedIn PDF carousel?",
    answer:
      "Yes, on your profile and on company pages. Add one PDF of up to 100 MB and 300 pages, give it a title, and LinkedIn shows each page as a slide.",
  },
  {
    question: "How long can a LinkedIn video be?",
    answer: "Up to 20 minutes and 500 MB, on your profile and on company pages.",
  },
  {
    question: "Will my links show a preview card?",
    answer:
      "Yes. LinkedIn doesn't build link previews for scheduled posts, so Zilfu does it for you: paste a link and it goes out with the page's title, description and image. If you attach your own media, that's what shows instead.",
  },
  {
    question: "LinkedIn has its own scheduler. Why use Zilfu?",
    answer:
      "If you only post from one profile, LinkedIn's scheduler may be all you need. Zilfu helps when LinkedIn is one of several accounts: one calendar for every network, weekly posting slots, your profile and pages side by side, and approvals before anything goes out.",
  },
  {
    question: "How many LinkedIn accounts can I connect?",
    answer:
      "Pro includes 10 social accounts, Growth 30, Business 100 and Scale 300, across every workspace you own. Your profile and each company page count as one account each.",
  },
  {
    question: "Does Zilfu include LinkedIn analytics?",
    answer:
      "Yes. Impressions, reactions, comments and reposts for every post, refreshed every four hours. Company pages also get follower growth; LinkedIn doesn't share follower counts for personal profiles.",
  },
  {
    question: "Is it safe to connect LinkedIn?",
    answer:
      "Yes. You connect through LinkedIn's official login, so Zilfu never sees your password, and you can remove access from your LinkedIn settings at any time.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/channels/linkedin",
    crumbs: [{ name: "LinkedIn", path: "/channels/linkedin" }],
    faq,
  });
}

function Preview() {
  return (
    <Stage hour="dawn" className="grid place-items-center px-5 py-10 sm:py-14">
      <div className="grid w-full max-w-md gap-3 text-left">
        <Paper className="rounded-3xl p-5 opacity-85">
          <p className="text-slate">Elsewhere</p>
          <p className="mt-2 break-all text-azure underline">https://juniper.example/journal/4</p>
        </Paper>
        <Paper className="overflow-hidden rounded-3xl">
          <p className="px-5 pt-5 text-slate">With Zilfu</p>
          <Photo name="glasses" className="mt-3 aspect-2/1 w-full" />
          <div className="p-5">
            <p className="text-xl leading-snug font-semibold tight">Where your $4 goes</p>
            <p className="mt-1 text-slate">juniper.example</p>
          </div>
        </Paper>
      </div>
    </Stage>
  );
}

export default function Page() {
  return (
    <ChannelPage
      on="linkedin"
      title={"Schedule your LinkedIn posts."}
      rest={"Look like you never stopped."}
      lead={
        "Write a week of posts for your profile and every company page you manage. Zilfu publishes them on time, PDF carousels and proper link previews included."
      }
      picture={<LinkedInFeed />}
      blocks={[
        {
          title: "Your name and your company's. One calendar.",
          body: "Connect once and Zilfu finds your profile and every company page you manage. Post as yourself on Tuesday, as the company on Thursday, and see both on one screen.",
          points: ["Text, images, video and PDF carousels", "Each page counts as one account"],
          link: { label: "How scheduling works", to: "/features/scheduling" },
          visual: <Window name="calendar-grid" hour="noon" />,
        },
        {
          title: "Links that look like you meant them.",
          body: "LinkedIn doesn't build a preview for scheduled links, so a link can go out as bare text. Zilfu builds the card for you, with the page's title and picture.",
          visual: <Preview />,
        },
        {
          title: "Legal wants to see it first? Fine.",
          body: "Send the post for review. Whoever has to say yes does it from a link, and it goes out at the hour you planned.",
          link: { label: "Approvals", to: "/features/approvals" },
          visual: <Window name="review" hour="dusk" shotClassName="sm:mx-auto sm:w-[84%]" />,
        },
      ]}
      limits={[
        ["300", "Pages in a PDF carousel, up to 100 MB"],
        ["20 min", "A video, up to 500 MB"],
        ["4 h", "Between refreshes of your numbers"],
        ["1", "Sign-in for your profile and all your pages"],
      ]}
      honest={
        "If you post from one profile and nowhere else, LinkedIn's own scheduler may be all you need. It also doesn't share follower counts for personal profiles, so we can only chart those for company pages."
      }
      faq={faq}
      related={[
        "/features/approvals",
        "/features/first-comment",
        "/features/team",
        "/features/analytics",
      ]}
      final={{
        title: "Write on Sunday night.",
        rest: "Be everywhere by Thursday.",
        lead: "Connect your profile and your page. Seven days free, no card.",
      }}
    />
  );
}
