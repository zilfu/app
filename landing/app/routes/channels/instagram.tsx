import { ChannelPage } from "~/components/page/channel-page";
import { InstagramFeed } from "~/components/page/feeds";
import { Window } from "~/components/page/visuals";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "navy" };

const pageTitle = "Instagram Scheduler: Schedule Reels, Stories and Carousels | Zilfu";

const description =
  "Plan a week of Instagram Reels, Stories, carousels and photos in one sitting. Zilfu posts them on time, adds your first comment and shows you what's working.";

const faq = [
  {
    question: "Do I need an Instagram Business or Creator account?",
    answer:
      "Yes, Instagram only allows scheduling for Business and Creator accounts. Switching is free and takes a minute in the Instagram app. You don't need a Facebook Page.",
  },
  {
    question: "Can Zilfu publish Reels and carousels automatically?",
    answer:
      "Yes. Reels, carousels of up to 10 photos or videos, and single photos all publish on their own at the time you pick. No reminders, no finishing the post on your phone.",
  },
  {
    question: "How long can a Reel be?",
    answer:
      "Up to 15 minutes and 300 MB, the most that Instagram accepts from a scheduler. Videos inside a carousel can be up to 60 seconds each.",
  },
  {
    question: "Can I schedule Instagram Stories?",
    answer:
      "Yes. Add one image or a video of up to 60 seconds, choose Story, and it publishes on its own. Stickers such as links, polls and music only exist in the Instagram app.",
  },
  {
    question: "Is it safe to schedule Instagram posts with Zilfu?",
    answer:
      "Yes. You connect through Instagram's official login, so Zilfu never sees your password, and you can remove access from your Instagram settings at any time.",
  },
  {
    question: "How many Instagram accounts can I connect?",
    answer:
      "Pro includes 10 social accounts, Growth 30, Business 100 and Scale 300, across every workspace you own. Give each brand or client its own workspace and switch in one click.",
  },
  {
    question: "Does Zilfu include Instagram analytics?",
    answer:
      "Yes. Reach, saves, shares and follower growth for every post, refreshed every four hours.",
  },
  {
    question: "Can I change a post after scheduling it?",
    answer:
      "Yes. Edit the caption, swap the media, move the time or cancel it, right up until it posts.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/channels/instagram",
    crumbs: [{ name: "Instagram", path: "/channels/instagram" }],
    faq,
  });
}

export default function Page() {
  return (
    <ChannelPage
      on="instagram"
      title={"Schedule a week of Instagram."}
      rest={"Before the first coffee."}
      lead={
        "Reels, Stories, carousels and photos, planned in one sitting and posted by themselves. No reminder on your phone, no finishing the post by hand."
      }
      picture={<InstagramFeed />}
      blocks={[
        {
          title: "It posts. You don't.",
          body: "Some schedulers send you a nudge and leave you to press the button. Zilfu publishes Reels, Stories and carousels straight to your profile at the minute you chose.",
          points: [
            "Edit, move or cancel right up until it posts",
            "If something goes wrong, you get an email and a retry button",
            "No Facebook Page needed",
          ],
          link: { label: "How scheduling works", to: "/features/scheduling" },
          visual: <Window name="calendar-grid" tone="sky" />,
        },
        {
          title: "Hashtags underneath. Caption on top.",
          body: "Write a line people want to read and put the tags and the link in a first comment. It goes up by itself, 5 minutes to 2 hours after the post.",
          link: { label: "First comment", to: "/features/first-comment" },
          visual: <Window name="compose-comment" tone="cobalt" />,
        },
        {
          title: "Then do more of what sold.",
          body: 'Reach, saves, shares and follower growth for every post, refreshed every four hours. The comments land in one inbox, so "do you ship?" gets an answer the same day.',
          link: { label: "Analytics", to: "/features/analytics" },
          visual: <Window name="analytics" tone="azure" />,
        },
      ]}
      limits={[
        ["15 min", "A Reel, up to 300 MB"],
        ["10", "Photos or videos in a carousel"],
        ["60 sec", "A Story, or a video in a carousel"],
        ["0", "Reminders to finish it on your phone"],
      ]}
      honest={
        "Instagram opens scheduling to Business and Creator accounts only. Switching is free and takes a minute. Stickers such as links, polls and music only exist in its own app."
      }
      faq={faq}
      related={[
        "/features/first-comment",
        "/features/link-in-bio",
        "/features/inbox",
        "/features/approvals",
      ]}
      final={{
        title: "Next week's grid,",
        rest: "done by lunch.",
        lead: "Connect Instagram, fill seven days and let it run. Seven days free, no card.",
      }}
    />
  );
}
