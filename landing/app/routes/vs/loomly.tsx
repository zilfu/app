import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a cheaper Loomly alternative?",
    answer:
      "For most teams, yes. Zilfu is one flat plan at $19/month with unlimited users and approvals, while Loomly's entry plan is about $49/month for 3 users and jumps to roughly $249 (its Beyond tier) for unlimited users. Loomly leads on built-in content ideation and asset mockups, so it does more on the creative side.",
  },
  {
    question: "Do client reviewers cost a seat like on Loomly?",
    answer:
      "No. On Zilfu, client reviewers don't cost extra. On Loomly, every collaborator counts against your plan's user seats, so adding a few client reviewers on the 3-seat Starter plan can push you to the $249 Beyond tier just to get more seats.",
  },
  {
    question: "Are approvals included?",
    answer:
      "Yes, on every Zilfu plan from $19, with reviewers at no extra cost. Loomly's approval workflows start on its paid Starter tier (the Free plan has none), and custom multi-step roles are reserved for its Beyond tier.",
  },
  {
    question: "What does Loomly do that Zilfu does not?",
    answer:
      "Loomly has a built-in post ideas and content-inspiration engine, an asset library with post and ad mockups (Canva, Unsplash, Drive), per-network optimization tips with a hashtag manager, and custom multi-step approval roles on Beyond. Zilfu focuses on scheduling, approvals, analytics and multi-account publishing rather than content ideation.",
  },
  {
    question: "Can I manage multiple accounts on the same network?",
    answer:
      "Yes, on any Zilfu plan, scheduled together in one workspace. On Loomly each account counts against your tier's social-account cap, and because it allows one account per platform per calendar, a second profile means another calendar.",
  },
  {
    question: "Is Zilfu's pricing predictable?",
    answer:
      "Yes: flat tiers ($19, $39, $79, $179) with unlimited users, approvals and posts. Loomly users report a steep jump between the Starter and Beyond tiers and occasional price increases.",
  },
];

export function meta() {
  return compareMeta({
    title: "Loomly Alternative — Approvals on Every Plan, Unlimited Users, Flat $19 | Zilfu",
    description:
      "A Loomly alternative without the $49-to-$249 seat cliff. Zilfu includes approvals from $19/mo with unlimited team members and client reviewers at no extra cost; Loomly gates unlimited users behind its $249 Beyond tier.",
    path: "/vs/loomly",
    name: "Loomly alternative",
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
      ["Pricing model", "Flat tiers", "Bundled users + accounts", "zilfu"],
      ["Entry price", "$19 / month, 10 accounts", "~$49 / month, 12 accounts", "zilfu"],
      ["11–12 accounts, up to 3 users", "$39 / month", "~$49 / month", "zilfu"],
      ["Team members", "Unlimited", "3, then ~$249 Beyond", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Use your paid seats", "zilfu"],
    ],
  },
  {
    title: "Approvals",
    rows: [
      ["Approval workflow", "Every plan", "Starter+, not Free", "zilfu"],
      ["Custom multi-step roles", "None", "Beyond tier", "rival"],
    ],
  },
  {
    title: "Content tools",
    rows: [
      ["Post ideas and inspiration", "None", "Yes", "rival"],
      ["Asset library and mockups", "None", "Yes", "rival"],
      ["Optimization tips, hashtag manager", "None", "Yes", "rival"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Snapchat, Google Business", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "None, Zapier only", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "None", "zilfu"],
    ],
  },
];

// Loomly's prices, billed annually, as of June 2026.
//
// Starter has 3 users and 12 accounts. More than 60 accounts have no public price, so
// every setup stays within 60.
const loomlyPlans = [
  { name: "Starter", price: 49, users: 3, profiles: 12 },
  { name: "Beyond", price: 249, users: Infinity, profiles: 60 },
];

// Common setups. Clients who review posts count as users.
const scenarios = [
  { who: "Small team", setup: "2 people, 8 accounts, approvals", people: 2, accounts: 8 },
  {
    who: "Team with a client reviewer",
    setup: "3 people and 1 client reviewer, 10 accounts",
    people: 4,
    accounts: 10,
  },
  {
    who: "Agency",
    setup: "5 teammates and 3 client reviewers, 40 accounts",
    people: 8,
    accounts: 40,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const loomly =
    loomlyPlans.find((candidate) => {
      return candidate.users >= scenario.people && candidate.profiles >= scenario.accounts;
    }) ?? loomlyPlans[loomlyPlans.length - 1];

  const plan = planFor(scenario.accounts);

  return {
    loomly: { tier: loomly.name, total: loomly.price },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Price",
    figure: "Flat, no 5x cliff",
    body: "$19/mo with unlimited users. No surprise jump when you add a teammate.",
    rival: "~$49 Starter to ~$249 Beyond, with nothing in between.",
  },
  {
    label: "Reviewers",
    figure: "Clients don't cost a seat",
    body: "Invite as many client reviewers as you like on every plan, with no per-seat charge.",
    rival: "every collaborator uses one of your paid user seats.",
  },
  {
    label: "Approvals",
    figure: "Sign-off on every plan",
    body: "Hold posts until a teammate or client approves, from $19.",
    rival: "no approvals on Free.",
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
  ["Planable", "/vs/planable"],
  ["Sendible", "/vs/sendible"],
  ["Hootsuite", "/vs/hootsuite"],
  ["Buffer", "/vs/buffer"],
] as const;

const comparison: Comparison = {
  name: "Loomly",
  title: "On Loomly, the fourth person costs $200 a month.",
  rest: "On Zilfu, nothing.",
  lead: "Loomly's entry plan is $49/month for 3 users, every client reviewer takes one of them, and unlimited users means its $249 Beyond tier. Zilfu is flat from $19/month, with unlimited team members, reviewers and approvals.",
  from: "From ~$49 / month",
  gist: {
    title: "Loomly is the ideation workspace.",
    rest: "Zilfu is flat, with unlimited reviewers.",
    body: "If you need approvals and a team, a 5x jump for the fourth seat is hard to justify. Zilfu is flat from $19. Bring the whole team, route posts through approvals, send clients branded reports and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "Loomly takes content ideation, mockups and multi-step roles. Zilfu takes price, unlimited users and reviewers, and the API.",
  disclaimer:
    "Published rates as of June 2026: Free; Starter about $49/month annual ($65 monthly) for 3 users and 12 accounts; Beyond about $249/month annual ($332 monthly) for unlimited users and 60 accounts; Enterprise custom. Loomly has changed pricing at short notice; verify on loomly.com.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.loomly.tier,
      total: bill.loomly.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Three common setups, priced on both at June 2026 annual rates.",
  reasons: {
    title: "When the seat cliff hits.",
    lead: "Loomly's approvals are good. The 3-seat cap that counts every client is the problem.",
    items: reasons,
  },
  switching: "Let Loomly publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
