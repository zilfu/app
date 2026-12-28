import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a cheaper SocialBee alternative?",
    answer:
      "For scheduling with a team, yes. Zilfu is one flat plan at $19/month with unlimited users and approvals, while SocialBee caps users (one user on its two cheapest plans, with extra seats about $10/month) and gates approvals behind its $49 Accelerate tier. SocialBee's evergreen category recycling is a real differentiator Zilfu doesn't have.",
  },
  {
    question: "Does Zilfu do evergreen content recycling like SocialBee?",
    answer:
      "No. SocialBee's category-based content queues and evergreen re-sharing are its signature feature, and Zilfu doesn't replicate them. Zilfu schedules posts into recurring time slots rather than auto-recycling a category library. If set-and-forget evergreen rotation is your core workflow, SocialBee does that well.",
  },
  {
    question: "Does Zilfu charge per seat or per profile?",
    answer:
      "Neither: flat plans with unlimited users, priced by the total connected-account cap rather than per profile or per seat. SocialBee meters both social profiles and users, with paid add-ons for extra profiles and extra seats.",
  },
  {
    question: "Are approvals included?",
    answer:
      "Yes, on every Zilfu plan from $19, with unlimited reviewers. SocialBee's post approval starts at its $49 Accelerate tier; its entry Bootstrap plan has none, and approvers occupy paid workspace seats.",
  },
  {
    question: "Can I run multiple accounts on the same network?",
    answer:
      "Yes, up to your plan's total account cap, scheduled together. On SocialBee each account is a social profile counted against your tier cap, and additional profiles are paid add-ons.",
  },
  {
    question: "Does SocialBee have a free plan?",
    answer:
      "No. SocialBee offers a 14-day trial rather than a free plan. Zilfu plans start at $19/month for 10 connected accounts, with unlimited posts, team members and approvals.",
  },
];

export function meta() {
  return compareMeta({
    title: "SocialBee Alternative — Unlimited Users, Approvals on Every Plan, Flat $19 | Zilfu",
    description:
      "A SocialBee alternative without per-profile and per-seat metering. Zilfu is flat from $19/mo with unlimited team members and approvals; SocialBee caps users on cheaper plans, gates approvals behind $49, and charges per profile.",
    path: "/vs/socialbee",
    name: "SocialBee alternative",
    published: "2026-06-25",
    modified: "2026-12-28",
    faq,
  });
}

// Each row ends with the winner, or null for a tie.
const table: Comparison["table"] = [
  {
    title: "Pricing & team",
    rows: [
      ["Pricing model", "Flat tiers", "Per profile + per seat", "zilfu"],
      ["Entry price", "$19 / month, 10 accounts", "$29 / month, 5 profiles", "zilfu"],
      ["Team members", "Unlimited", "1 on entry tiers, ~$10 / extra", "zilfu"],
      ["Accounts per network", "Any mix, one pool", "Capped per tier + add-ons", "zilfu"],
    ],
  },
  {
    title: "Approvals",
    rows: [
      ["Approval workflow", "Every plan", "Accelerate+ at $49 / month", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Paid workspace seats", "zilfu"],
    ],
  },
  {
    title: "Content automation",
    rows: [
      ["Evergreen category recycling", "None", "Yes", "rival"],
      ["Post variations", "None", "Yes", "rival"],
      ["AI content copilot", "None", "Yes", "rival"],
      ["Recurring time slots", "Yes", "Yes", null],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Google Business, Bluesky", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "None, Zapier or Make", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "None", "zilfu"],
    ],
  },
];

// SocialBee's monthly prices, as of June 2026.
//
// Extra users cost about $10 each. Extra profiles have no public price, so a plan must
// include them all.
const socialbeePlans = [
  { name: "Bootstrap", price: 29, accounts: 5, users: 1, approvals: false },
  { name: "Accelerate", price: 49, accounts: 10, users: 1, approvals: true },
  { name: "Pro", price: 99, accounts: 25, users: 3, approvals: true },
];

const EXTRA_USER = 10;

// Common setups, all within 25 profiles, on the cheapest plan with the extra users
// included.
const scenarios = [
  { who: "Solo creator", setup: "1 person, 5 accounts", people: 1, accounts: 5, approvals: false },
  {
    who: "Freelancer with client sign-off",
    setup: "1 person, 10 accounts, approvals",
    people: 1,
    accounts: 10,
    approvals: true,
  },
  {
    who: "Small team",
    setup: "3 people, 10 accounts, approvals",
    people: 3,
    accounts: 10,
    approvals: true,
  },
  {
    who: "Agency",
    setup: "5 people, 25 accounts, approvals",
    people: 5,
    accounts: 25,
    approvals: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const socialbee = socialbeePlans
    .filter((candidate) => {
      return (
        candidate.accounts >= scenario.accounts && (!scenario.approvals || candidate.approvals)
      );
    })
    .map((candidate) => {
      const users = Math.max(0, scenario.people - candidate.users);

      return { name: candidate.name, total: candidate.price + users * EXTRA_USER };
    })
    .reduce((cheapest, candidate) => {
      return candidate.total < cheapest.total ? candidate : cheapest;
    });

  const plan = planFor(scenario.accounts);

  return {
    socialbee: socialbee,
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Pricing",
    figure: "Flat, unlimited users",
    body: "Add account managers, freelancers and clients without buying a seat for each. $19/mo covers 10 accounts.",
    rival: "one user on its cheaper tiers; extra seats about $10/month each.",
  },
  {
    label: "Approvals",
    figure: "Sign-off on every plan",
    body: "Hold posts until a teammate or client approves, from $19, with reviewers at no extra cost.",
    rival: "no approvals on Bootstrap; they start at the $49 Accelerate tier.",
  },
  {
    label: "Multi-account",
    figure: "No per-profile add-ons",
    body: "Connect several accounts per network up to your plan cap: 10 on Pro, 30 on Growth, 100 on Business, 300 on Scale.",
    rival: "social profiles are capped per tier; more are paid add-ons.",
  },
];

const steps = [
  {
    title: "Create your account",
    body: "Pick the plan that fits your account count.",
    time: "~20 seconds",
  },
  {
    title: "Connect your accounts",
    body: "Each network's official sign-in. No export or CSV.",
    time: "~30 seconds each",
  },
  {
    title: "Invite clients and team",
    body: "Add teammates and client reviewers at no per-seat cost, then set your approval flow.",
    time: "~1 minute",
  },
];

const others = [
  ["Publer", "/vs/publer"],
  ["Buffer", "/vs/buffer"],
  ["Later", "/vs/later"],
  ["SocialPilot", "/vs/socialpilot"],
] as const;

const comparison: Comparison = {
  name: "SocialBee",
  title: "Bring two teammates and SocialBee costs $69.",
  rest: "Zilfu stays at $19.",
  lead: "SocialBee meters social profiles and seats, with one user on its cheaper tiers and approvals from $49. Zilfu is flat from $19/month, with unlimited team members and approvals included.",
  from: "From $29 / month + seats",
  gist: {
    title: "SocialBee recycles evergreen content.",
    rest: "Zilfu is flat, with unlimited users.",
    body: "If you need a team and approvals, per-seat and per-profile metering adds up. Zilfu is flat from $19. Bring the whole team, route posts through approvals, send clients branded reports and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "SocialBee takes evergreen recycling and content automation. Zilfu takes price, team model, profile limits and approvals.",
  disclaimer:
    "Published list rates as of June 2026: Bootstrap $29 (5 profiles, 1 user), Accelerate $49 (10 profiles, 1 user) and Pro $99 (25 profiles, 3 users), plus higher agency tiers; extra profiles and users are paid add-ons. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.socialbee.name,
      total: bill.socialbee.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 2,
  billNote: "Four common setups, priced on both at June 2026 rates, extra seats included.",
  reasons: {
    title: "When the metering outweighs the queue.",
    lead: "SocialBee's recycling is genuinely useful. Its per-seat, per-profile model is the cost.",
    items: reasons,
  },
  switching: "Let SocialBee publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
