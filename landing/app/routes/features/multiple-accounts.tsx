import { Check } from "lucide-react";
import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Paper } from "~/components/ui/mock";
import { NetworkIcon } from "~/components/ui/network-icon";
import { Heading, Section } from "~/components/ui/section";
import { Photo } from "~/components/ui/shot";
import type { NetworkKey } from "~/data/networks";
import { money, plans } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "sky" };

const pageTitle = "Manage Multiple Social Media Accounts per Network | Zilfu";

const description =
  "Connect several Facebook Pages, multiple X profiles and two LinkedIn organizations in one workspace, then pick which ones each post goes to. No social sets, no per-account fees.";

const faq = [
  {
    question: "Can I connect more than one account on the same network?",
    answer:
      "Yes. Connect as many accounts per network as you need, like several Facebook Pages, multiple X profiles or two LinkedIn organizations, all in one workspace with no social-set fee.",
  },
  {
    question: "Is there an extra charge for a second Instagram or Facebook account?",
    answer:
      "No. Your plan caps the total number of connected accounts (10 on Pro, 30 on Growth, 100 on Business, 300 on Scale), not how many sit on one network.",
  },
  {
    question: "Which networks can I connect?",
    answer: "Threads, Instagram, TikTok, YouTube, Facebook, Pinterest, LinkedIn, X and Bluesky.",
  },
  {
    question: "How do I choose which accounts a post goes to?",
    answer:
      "Tick them in the composer. Write once and send to several, and each account gets its own copy you can edit or approve on its own.",
  },
  {
    question: "Can I pick which Facebook Pages or LinkedIn organizations to connect?",
    answer:
      "Yes. When you connect Facebook or LinkedIn you choose exactly which Pages or organizations to bring in, and each one shows up as its own account.",
  },
  {
    question: "Does reconnecting an account use up a slot?",
    answer:
      "No. Reconnecting an account that's already there is free. Only adding a new account counts toward your plan.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/multiple-accounts",
    crumbs: [{ name: "Multiple accounts", path: "/features/multiple-accounts" }],
    faq,
  });
}

const accounts: { name: string; photo: string; on: NetworkKey; picked?: boolean }[] = [
  { name: "Juniper Coffee", photo: "heart", on: "instagram", picked: true },
  { name: "Juniper Bakery", photo: "croissant", on: "instagram", picked: true },
  { name: "Clay & Kiln", photo: "wheel", on: "instagram" },
  { name: "Juniper Coffee", photo: "heart", on: "facebook", picked: true },
  { name: "Juniper Bakery", photo: "croissant", on: "facebook" },
  { name: "Clay & Kiln", photo: "wheel", on: "facebook" },
  { name: "Juniper Coffee", photo: "heart", on: "tiktok", picked: true },
  { name: "Clay & Kiln", photo: "wheel", on: "pinterest" },
  { name: "Juniper Coffee", photo: "heart", on: "linkedin" },
];

const fits: Record<string, string> = {
  pro: "One café, one bakery, all their networks",
  growth: "A few clients and a small team",
  business: "An agency with real volume",
  scale: "Many brands in many places",
};

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="Five Instagrams?"
          rest="Same price as one."
          lead="Connect as many accounts per network as your plan holds, in any mix, and tick the ones each post goes to. No social sets, no fee for the second account."
        >
          <Stage tone="sky" className="px-4 py-10 sm:px-14 sm:py-16">
            <ul className="mx-auto grid max-w-5xl gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
              {accounts.map((account, index) => {
                return (
                  <li key={account.name + account.on} className={index > 5 ? "max-sm:hidden" : ""}>
                    <Paper
                      className={`flex items-center gap-3.5 p-3.5 ${account.picked ? "ring-2 ring-azure" : ""}`}
                    >
                      <span className="relative shrink-0">
                        <Photo name={account.photo} className="size-13 rounded-full" />
                        <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-white shadow-sm">
                          <NetworkIcon name={account.on} className="size-3.5" />
                        </span>
                      </span>
                      <span className="flex-1 text-lg font-medium tight">{account.name}</span>
                      <span
                        className={`grid size-6 place-items-center rounded-full border-2 ${account.picked ? "border-azure bg-azure text-white" : "border-line"}`}
                      >
                        {account.picked && <Check className="size-3.5" strokeWidth={3.5} />}
                      </span>
                    </Paper>
                  </li>
                );
              })}
            </ul>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "Log in once. Then stop logging in.",
          body: "Every account is a row in one list. Bring in a whole set of Facebook Pages or LinkedIn organizations in one go and choose exactly which ones come along.",
          points: [
            "Reconnecting never uses up a slot",
            "A workspace per brand keeps them apart",
            "Your client can connect theirs from a link",
          ],
          link: { label: "Client links", to: "/features/client-links" },
          visual: <Window name="accounts" tone="cobalt" />,
        },
        {
          title: "One post. Each brand in its own words.",
          body: "Write it once and send it to many. Every account gets its own copy, so the bakery can say it its way without anyone pasting anything.",
          visual: <Window name="compose-accounts" tone="navy" />,
        },
      ]}
      swaps={{
        title: "What the second account costs.",
        rest: "Elsewhere, and here.",
        rows: [
          ["Paying again for a second Instagram.", "As many per network as your plan holds."],
          [
            "Logging out and back in to post as the other brand.",
            "Tick the ones each post goes to.",
          ],
          ['Buying a "social set" for every brand.', "No sets. Just accounts."],
          ["Connecting Pages one login at a time.", "Pick every Page or org in one go."],
          ["Pasting one post into five accounts.", "Write once, send to many."],
          ["Losing a slot every time you reconnect.", "Reconnects are always free."],
        ],
      }}
      faq={faq}
      faqTitle="Before you connect them all."
      related={[
        "/features/client-links",
        "/features/scheduling",
        "/features/team",
        "/features/approvals",
      ]}
      final={{
        title: "Bring all of them.",
        rest: "Ten fit in the trial.",
        lead: "Connect your real accounts and post to every one this week. Seven days free, no card.",
      }}
    >
      <Section>
        <Heading title="Count them." rest="That's the bill." />
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => {
            return (
              <li key={plan.key} className="rounded-3xl bg-mist p-7">
                <p className="text-6xl display tabular-nums">{plan.limit}</p>
                <p className="text-slate">accounts</p>
                <p className="mt-8 text-2xl heading">{money(plan.price)} a month</p>
                <p className="mt-1.5 text-pretty text-slate">{fits[plan.key]}</p>
              </li>
            );
          })}
        </ul>
      </Section>
    </FeaturePage>
  );
}
