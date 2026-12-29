import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Bubble, Note, Paper } from "~/components/ui/mock";
import { NetworkIcon, NetworkTile } from "~/components/ui/network-icon";
import { networks } from "~/data/networks";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "cobalt" };

const pageTitle = "Client Links: Clients Connect Their Own Social Accounts | Zilfu";

const description =
  "Send your client a link. They sign in on Instagram, Facebook, TikTok, LinkedIn, Threads or Pinterest themselves, and the accounts land in their workspace. No passwords shared.";

const faq = [
  {
    question: "What is a client link?",
    answer:
      "A link you create in a client's workspace and send to them. They open it, pick a network, and sign in on that network's own screen. The account then appears in the workspace, ready to schedule, without the client ever giving you their password.",
  },
  {
    question: "Does my client need a Zilfu account?",
    answer:
      "No. The link is all they need. They never create a login, never take a seat, and never see your dashboard.",
  },
  {
    question: "Do I ever see their password?",
    answer:
      "No. The client types it on Instagram's, Facebook's or TikTok's own sign-in screen, not on Zilfu. The network then gives Zilfu permission to post, the same way it does when you connect your own account.",
  },
  {
    question: "Which networks can a client connect?",
    answer:
      "Instagram, Facebook, TikTok, LinkedIn, Threads and Pinterest. When one login reaches several Facebook Pages or LinkedIn organizations, the client ticks the ones to share and the rest stay private.",
  },
  {
    question: "What does my client see?",
    answer:
      "A short page with your agency's name, who invited them, the networks they can connect and when the link expires. After connecting, they see exactly which accounts they shared. Nothing about your other clients or your posts.",
  },
  {
    question: "How long does a link work?",
    answer:
      "48 hours. You can revoke it sooner, and creating a new link replaces the old one, so a workspace only ever has one link out at a time.",
  },
  {
    question: "Will I know when it's used?",
    answer:
      "Yes. Whoever created the link gets an email each time the client connects through it, listing the accounts that arrived.",
  },
  {
    question: "What if a client's connection expires later?",
    answer:
      "Send them a new link. Connecting an account the workspace already has refreshes it, and it doesn't take up another slot on your plan.",
  },
  {
    question: "Is it included in my plan?",
    answer:
      "Yes, on every paid plan, starting at $19/month. Accounts a client connects count toward your plan's account limit like any other.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/client-links",
    crumbs: [{ name: "Client links", path: "/features/client-links" }],
    faq,
  });
}

const connectable = networks.filter((network) => {
  return network.key !== "x" && network.key !== "youtube";
});

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="“What's your Instagram password?”"
          rest="Never send that text again."
          lead="Send your client a link. They sign in on Instagram, Facebook, TikTok, LinkedIn, Threads or Pinterest themselves, and the accounts land in their workspace."
        >
          <Stage
            tone="cobalt"
            className="grid place-items-center gap-4 px-4 py-12 sm:py-20 lg:grid-cols-2 lg:px-16"
          >
            <Paper className="w-full max-w-md rounded-3xl p-6 text-left sm:p-8">
              <p className="text-slate">Northside Studio invited you</p>
              <p className="mt-1.5 text-2xl heading">Connect your accounts to Northside Studio</p>
              <ul className="mt-6 grid grid-cols-2 gap-2">
                {connectable.map((network) => {
                  return (
                    <li
                      key={network.key}
                      className="flex items-center gap-2.5 rounded-xl bg-mist px-3.5 py-3 font-medium tight"
                    >
                      <NetworkIcon name={network.key} className="size-5" />
                      {network.name}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-5 text-sm text-slate">
                No password is shared. The link works for 48 hours.
              </p>
            </Paper>
            <div className="grid w-full max-w-md gap-3 text-left">
              <Note>Your client connected 2 accounts</Note>
              {(["instagram", "facebook"] as const).map((key) => {
                return (
                  <Paper key={key} className="flex items-center gap-4 p-4">
                    <NetworkTile name={key} />
                    <span>
                      <span className="block font-medium tight">Juniper Coffee</span>
                      <span className="text-sm text-slate">Ready to schedule</span>
                    </span>
                  </Paper>
                );
              })}
            </div>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "Onboard a client without a call.",
          body: "Create the link in their workspace, paste it in a message, get on with your day. You get an email each time they connect something, with the list.",
          points: ["Works for 48 hours, or until you cancel it", "One live link per workspace"],
          visual: (
            <Stage tone="sky" className="grid h-88 grid-cols-1 place-items-center p-6 sm:h-[30rem]">
              <div className="grid w-full max-w-md gap-2.5 text-left">
                <Bubble from="you" dark>
                  Hi Daniel! Tap this, sign in to your accounts, and we're set for January.
                  <span className="mt-2 block rounded-xl bg-white/20 px-3 py-2 text-sm break-all">
                    app.zilfu.app/connect/k3Q9vXbT2m
                  </span>
                </Bubble>
                <Bubble from="them" className="shadow-float">
                  That was it?
                </Bubble>
                <Bubble from="you" dark>
                  That was it.
                </Bubble>
              </div>
            </Stage>
          ),
        },
        {
          title: "They choose what you see.",
          body: "If one login reaches six Facebook Pages, your client ticks the two that are yours to run. The rest stay private, and so do your other clients.",
          points: [
            "No Zilfu account and no seat for the client",
            "The code goes to the person signing in, not to you",
            "Reconnecting an expired account costs no extra slot",
          ],
          visual: <Window name="accounts" tone="navy" />,
        },
      ]}
      swaps={{
        title: "Getting access used to take a week.",
        rows: [
          [
            "Asking a client to text you their password.",
            "They sign in themselves. You never see it.",
          ],
          ["Waiting on a login code from a client in a meeting.", "Nothing to forward."],
          ["Walking a client through adding you as a Page admin.", "They tick the Pages to share."],
          [
            'Asking "did you connect it yet?" for the third time.',
            "An email tells you when they do.",
          ],
          ["Chasing a client to fix a login that expired.", "Send a new link."],
          ["Paying for an onboarding tool on the side.", "Included on every plan."],
        ],
      }}
      faq={faq}
      faqTitle="Before you send the link."
      related={[
        "/features/approvals",
        "/features/multiple-accounts",
        "/features/team",
        "/features/analytics",
      ]}
      final={{
        title: "Sign the client today.",
        rest: "Post for them tonight.",
        lead: "Send your first client link during the trial. Seven days free, no card.",
      }}
    />
  );
}
