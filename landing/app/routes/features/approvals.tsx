import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Bubble, Note } from "~/components/ui/mock";
import { Phone, Shot } from "~/components/ui/shot";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "cobalt" };

const pageTitle = "Social Media Approval Workflow for Clients and Teams | Zilfu";

const description =
  "Send clients one link to approve posts or ask for changes, with no account. Approved posts go out at the planned time. Unlimited free reviewers on every plan.";

const faq = [
  {
    question: "Which plans include approvals?",
    answer:
      "Every plan. Pro, Growth, Business and Scale all include the full approval workflow and unlimited reviewers, starting at $19/month.",
  },
  {
    question: "Can clients approve posts without an account?",
    answer:
      "Yes. Send them an approval link: they type their name, see the posts that are waiting and approve them or ask for changes. If you'd rather give them a login, invite them as an Approver. They can also comment, but can't write, publish, connect accounts or change settings.",
  },
  {
    question: "What does a client see with the link?",
    answer:
      "Only the posts of one workspace that are waiting for approval. They never see your team's comments, your other clients or anything that is already out. You can replace the link or turn it off at any time.",
  },
  {
    question: "Do reviewers cost extra?",
    answer:
      "No. Every plan includes unlimited team members, so bringing a client in to review never changes the price.",
  },
  {
    question: "What happens when a post is approved?",
    answer:
      "It's scheduled, or published straight away, exactly as the author planned, and the author gets an email saying it was approved.",
  },
  {
    question: "What does “request changes” do?",
    answer:
      "It sends the post back to draft with a note on what to fix. The author edits it and sends it for review again, and every round is kept on the post.",
  },
  {
    question: "Can the author edit a post while it's pending?",
    answer:
      "Yes. The author can withdraw it from review at any time, keep editing, and send it again. No approver is needed to unlock it.",
  },
  {
    question: "What if one post goes to several accounts?",
    answer:
      "Each account's version is reviewed on its own, so you can approve Instagram now and send LinkedIn back for edits.",
  },
  {
    question: "Do people who can publish have to go through review?",
    answer:
      "No. Anyone with publish rights posts directly. They can still send a single post for review when they want a second pair of eyes.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/approvals",
    crumbs: [{ name: "Approvals", path: "/features/approvals" }],
    faq,
  });
}

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="Get the yes."
          rest="Skip the email chain."
          lead="Send your client one link. They see their posts, tap approve or ask for a change, and never create an account. Whatever they approve goes out at the time you planned."
        >
          <Stage tone="cobalt" className="h-[30rem] sm:h-[38rem]">
            <div className="absolute top-16 left-[8%] hidden w-[37rem] overflow-hidden rounded-2xl bg-white shadow-lift lg:block">
              <Shot name="review" alt="" className="w-full rounded-none" />
            </div>
            <Phone
              name="approve"
              alt=""
              eager
              className="absolute top-10 left-1/2 w-60 -translate-x-1/2 text-left sm:top-14 sm:w-72 lg:left-[68%]"
            />
            <Note className="absolute bottom-8 left-1/2 -translate-x-1/2 sm:bottom-12 lg:left-[52%] lg:translate-x-0">
              Daniel approved it. Out Thursday
            </Note>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "Your client will actually do this one.",
          body: "No login, no password, no app to learn. They open the link on a phone, type their name and see only the posts waiting for them.",
          points: [
            "Approve, or ask for changes with a note",
            "They never see your comments or your other clients",
            "Replace the link or switch it off whenever you like",
          ],
          visual: (
            <Stage
              tone="sky"
              className="grid min-h-88 grid-cols-1 place-items-center p-6 sm:h-[30rem]"
            >
              <div className="grid w-full max-w-md gap-2.5 text-left">
                <Bubble from="you" dark>
                  Three posts for next week, Daniel. Have a look when you can.
                  <span className="mt-2 block rounded-xl bg-white/20 px-3 py-2 text-sm break-all">
                    app.zilfu.app/approve/k7Qm2xRt9b
                  </span>
                </Bubble>
                <Bubble from="them" className="shadow-float">
                  Done. Moved one word on Saturday's.
                </Bubble>
                <div className="mt-4 grid gap-2">
                  <Note>Winter blend, approved</Note>
                  <Note>Oven day, approved</Note>
                  <Note tone="wait">Saturday cupping, sent back</Note>
                </div>
              </div>
            </Stage>
          ),
        },
        {
          title: "Nothing goes out until somebody says so.",
          body: "A creator sends a post for review and it waits. Approve it and it keeps the time it was planned for. Send it back and the note stays on the post, not in an inbox three people share.",
          points: [
            "Every round of changes is kept on the post",
            "Each account's version is approved on its own",
            "The author gets an email when it moves",
          ],
          visual: <Window name="review" tone="navy" />,
        },
        {
          title: "See what's stuck, and with whom.",
          body: "One list holds every post that is waiting, sent back or approved, for every account. You'll know what to chase before the client asks where it is.",
          link: { label: "How agencies run on this", to: "/for/agencies" },
          visual: (
            <Window
              name="approvals"
              tone="azure"
              className="sm:h-96"
              shotClassName="w-[46rem] max-w-none sm:w-[60rem]"
            />
          ),
        },
      ]}
      swaps={{
        title: "The old way to get a yes.",
        rest: "And the new one.",
        rows: [
          ["Emailing screenshots and waiting for a reply.", "One link. It waits for a yes."],
          ["Sharing your password so the client can check.", "They look with no account at all."],
          ["Digging for notes across three email threads.", "Notes live on the post."],
          ["Rebuilding the post after one small edit.", "Send it back with a note."],
          ["Rescheduling everything once it's approved.", "It goes out at the time you planned."],
          [
            "Paying for a seat so a client can click approve.",
            "Reviewers are free, on every plan.",
          ],
        ],
      }}
      faq={faq}
      faqTitle="Before you send the link."
      related={[
        "/features/team",
        "/features/client-links",
        "/features/scheduling",
        "/features/analytics",
      ]}
      final={{
        title: "Send one link tonight.",
        rest: "Wake up to a yes.",
        lead: "Schedule three posts, send the link to one client and see how fast it comes back. Seven days free, no card.",
      }}
    />
  );
}
