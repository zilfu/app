import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Note, Paper } from "~/components/ui/mock";
import { Photo } from "~/components/ui/shot";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "azure" };

const pageTitle = "Schedule a First Comment on Instagram, Facebook and LinkedIn | Zilfu";

const description =
  "Write the comment with your post and Zilfu posts it for you, 5 minutes to 2 hours after the post goes live. Keep links and hashtags out of the caption. Every plan.";

const faq = [
  {
    question: "What is a scheduled first comment?",
    answer:
      "A comment you write in advance that Zilfu posts on your own post for you. You add it while scheduling, pick when it should appear, and never have to come back to paste the link yourself.",
  },
  {
    question: "Which networks support it?",
    answer:
      "Instagram, Facebook, LinkedIn, Threads and Bluesky. On Threads and Bluesky the comment goes up as a reply to your post.",
  },
  {
    question: "Why put my link in a comment instead of the caption?",
    answer:
      "Feeds tend to favour posts that keep people in the app and can hold back ones that send them away. A link-free caption reads as native content, while your call to action still sits at the top of the comments.",
  },
  {
    question: "When does the comment post?",
    answer:
      "Between 5 minutes and 2 hours after your post goes live, whichever you pick. The delay counts from the moment the post actually publishes, not when it was queued.",
  },
  {
    question: "Can I edit or cancel it after scheduling?",
    answer:
      "Yes. Change the text or the timing, or cancel it, any time before it goes out, even after the post itself has published.",
  },
  {
    question: "What happens if my post doesn't go out?",
    answer: "The comment is skipped. It's tied to its post and never goes up without it.",
  },
  {
    question: "Can I add a comment to a post I already scheduled?",
    answer:
      "Yes. Open the scheduled post and add a follow-up comment, or change the one that's there.",
  },
  {
    question: "Is it included in my plan?",
    answer: "Yes. Scheduled comments are on every plan, starting at $19/month.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/first-comment",
    crumbs: [{ name: "First comment", path: "/features/first-comment" }],
    faq,
  });
}

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="Link in the comments."
          rest="Posted for you."
          lead="Write the comment with the post. Zilfu puts it under the post once it's live, on Instagram, Facebook, LinkedIn, Threads and Bluesky. The caption stays clean and your alarm stays off."
          second={{ label: "How it works", href: "/docs/first-comments" }}
        >
          <Stage tone="azure" className="grid place-items-center px-4 py-12 sm:py-16">
            <div className="grid w-full max-w-4xl items-center gap-5 text-left md:grid-cols-[1fr_1.1fr] md:gap-10">
              <Paper className="overflow-hidden rounded-3xl">
                <p className="flex justify-between px-5 py-3.5 font-medium tight">
                  junipercoffee <span className="font-normal text-slate">Thu, 9:00</span>
                </p>
                <Photo name="heart" className="aspect-square w-full" />
                <p className="px-5 py-4 leading-snug">
                  Our winter blend is here. Cocoa, orange and a long finish. Link in the comments.
                </p>
              </Paper>
              <div className="grid gap-3">
                <Note>9:00, the post is live</Note>
                <span className="-my-3 ml-6 h-12 w-0.5 bg-white" />
                <Paper className="p-5">
                  <p className="font-medium tight">junipercoffee</p>
                  <p className="mt-1 text-lg leading-snug">
                    Order it here, we ship the same day:{" "}
                    <span className="text-azure">juniper.example/shop</span>
                  </p>
                </Paper>
                <Note>9:45, the comment posts itself</Note>
                <span className="-my-3 ml-6 h-12 w-0.5 bg-white" />
                <Paper className="w-fit p-5">
                  <p className="font-medium tight">giulia.makes</p>
                  <p className="mt-1 text-lg leading-snug">Just ordered two bags</p>
                </Paper>
              </div>
            </div>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "Captions sell. Links interrupt.",
          body: "Feeds tend to hold back posts that send people away. Keep the link and the hashtags out of the caption, and put them one tap below where the interested people look.",
          points: [
            "Anywhere from 5 minutes to 2 hours after the post",
            "The clock starts when the post is really live",
            "No post, no comment: it never goes up on its own",
          ],
          link: { label: "How to schedule a first comment", to: "/docs/first-comments" },
          visual: <Window name="compose-comment" tone="cobalt" />,
        },
      ]}
      swaps={{
        title: "The 9 o'clock alarm.",
        rest: "Delete it.",
        rows: [
          ["Putting the link in the caption and losing reach.", "The link goes in the comment."],
          [
            "Setting an alarm to comment the second it posts.",
            "Written with the post. Posts itself.",
          ],
          ["A wall of hashtags under your caption.", "Hashtags live in the comment."],
          ["Guessing when the post actually went live.", "The delay starts when it publishes."],
          ["Deleting a comment to fix one word.", "Edit or cancel it until it posts."],
          ["Paying for a second tool just to comment.", "On every plan, in the same composer."],
        ],
      }}
      faq={faq}
      faqTitle="Before you drop the link."
      related={[
        "/features/scheduling",
        "/features/inbox",
        "/features/link-in-bio",
        "/features/analytics",
      ]}
      final={{
        title: "Schedule the post.",
        rest: "Schedule the sale under it.",
        lead: "Write both in one go and leave your phone in your pocket. Seven days free, no card.",
      }}
    />
  );
}
