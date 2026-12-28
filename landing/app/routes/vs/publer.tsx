import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "How much does Publer actually cost for 10 social accounts?",
    answer:
      "Publer bills per account and per member. On Business, the tier with analytics and API access, 10 accounts with a 3-person team works out to about $69/month (9 billed accounts at $7 plus 2 extra members at $3, since every 10th account is free). Zilfu Pro covers 10 accounts with unlimited team members for a flat $19/month.",
  },
  {
    question: "Does Publer charge per team member?",
    answer:
      "Yes. Each additional member is $2/month on Professional and $3/month on Business, and the Free plan is single-user. Zilfu includes unlimited team members on every plan.",
  },
  {
    question: "Does Publer's free plan support X (Twitter)?",
    answer:
      "No. X is excluded from Publer's free plan, which also caps each account at 10 pending scheduled posts and keeps only 24 hours of post history. Zilfu plans start at $19/month for 10 connected accounts, with unlimited posts, team members and approvals.",
  },
  {
    question: "Which Publer plan includes analytics and API access?",
    answer:
      "Business only: $7 per account plus $3 per member each month. Zilfu includes analytics, a REST API, signed webhooks and a hosted MCP server on every plan.",
  },
  {
    question: "Does Publer have approval workflows on the free plan?",
    answer:
      "No. Publer's free plan is single-user, so approvals only exist once you pay for additional members. Zilfu ships approvals on every plan, with client reviewers at no extra cost.",
  },
  {
    question: "Does Zilfu support Telegram, Mastodon, Bluesky or Google Business like Publer?",
    answer:
      "No. Publer's network list is genuinely broader, and it also publishes to WordPress. Zilfu covers Instagram, Facebook, TikTok, YouTube, Pinterest, X, LinkedIn and Threads, and focuses on flat pricing, approvals and multi-account publishing on those networks.",
  },
];

export function meta() {
  return compareMeta({
    title: "Publer Alternative — Flat Pricing Instead of the Per-Account Calculator | Zilfu",
    description:
      "A Publer alternative with flat pricing: Zilfu is $19/mo for up to 10 accounts with unlimited team members and everything included. Publer bills $4–7 per account plus $2–3 per member, with analytics and API on Business.",
    path: "/vs/publer",
    name: "Publer alternative",
    published: "2026-07-05",
    modified: "2026-12-28",
    faq,
  });
}

// Each row ends with the winner, or null for a tie.
const table: Comparison["table"] = [
  {
    title: "Pricing & team",
    rows: [
      ["Pricing model", "Flat tiers", "$4–7 / account + $2–3 / member", "zilfu"],
      ["10 accounts, 3 people", "$19 / month", "~$69 / month on Business", "zilfu"],
      ["100 accounts", "$79 / month", "~$642 / month on Business", "zilfu"],
      ["Team members", "Unlimited", "Paid per member", "zilfu"],
      ["1–3 accounts, solo", "$19 / month", "Free plan", "rival"],
    ],
  },
  {
    title: "Approvals & analytics",
    rows: [
      ["Approval workflow", "Every plan", "Needs paid members", "zilfu"],
      ["Client reviewers", "Unlimited, free", "$2–3 / month each", "zilfu"],
      ["Analytics", "Every plan", "Business only", "zilfu"],
      ["Link in bio", "Included, unbranded", "Publer-branded on Free", "zilfu"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest", "Yes", "Yes", null],
      ["X", "Every plan", "Paid plans only", "zilfu"],
      ["YouTube", "Yes", "Yes", null],
      ["Bluesky, Mastodon, Telegram, WordPress, Google Business", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Bulk tools & AI",
    rows: [
      ["Bulk CSV scheduling", "None", "Up to 500 posts", "rival"],
      ["RSS auto-posting", "None", "Yes", "rival"],
      ["Evergreen content", "Recurring slots + queue", "Spintax recycling", null],
      ["AI assistant & browser extension", "None", "Yes", "rival"],
      ["Social inbox", "Comments, 3 networks", "None", "zilfu"],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "Business & Enterprise", "zilfu"],
      ["Webhooks", "Signed, every plan", "None", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "Business & Enterprise", "zilfu"],
    ],
  },
];

// Publer's monthly prices, as of June 2026, per account and per extra user. Every 10th
// account is free. Analytics and the API need Business.
const publerPlans = {
  professional: { name: "Professional", account: 4, member: 2 },
  business: { name: "Business", account: 7, member: 3 },
};

// Common setups, all with fewer than 10 users, because more get a free one.
const scenarios = [
  {
    who: "Solo creator",
    setup: "1 person, 10 accounts, no analytics",
    people: 1,
    accounts: 10,
    analytics: false,
  },
  {
    who: "Small team",
    setup: "3 people, 10 accounts, analytics",
    people: 3,
    accounts: 10,
    analytics: true,
  },
  {
    who: "Agency",
    setup: "6 people, 40 accounts, analytics",
    people: 6,
    accounts: 40,
    analytics: true,
  },
  {
    who: "Growing agency",
    setup: "8 people, 100 accounts, analytics",
    people: 8,
    accounts: 100,
    analytics: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const publer = scenario.analytics ? publerPlans.business : publerPlans.professional;
  const accounts = scenario.accounts - Math.floor(scenario.accounts / 10);
  const total = accounts * publer.account + (scenario.people - 1) * publer.member;

  const plan = planFor(scenario.accounts);

  return {
    publer: { tier: publer.name, total },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Pricing",
    figure: "Flat, not a formula",
    body: "$19/mo for up to 10 accounts, even 10 on the same network, with unlimited users. No spreadsheet to predict your bill.",
    rival: "$7/account + $3/member on Business: ~$69/mo for 10 accounts and 3 people.",
  },
  {
    label: "Team",
    figure: "Teammates are free",
    body: "Invite account managers, freelancers and client reviewers without buying seats.",
    rival: "$2–3/mo per additional member, and the free plan is single-user.",
  },
  {
    label: "Included",
    figure: "Everything on every plan",
    body: "Analytics, X, an unbranded link in bio, a REST API, signed webhooks, MCP and approvals, from $19/month.",
    rival: "analytics and API need Business; X is paid-only.",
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
  ["Buffer", "/vs/buffer"],
  ["SocialPilot", "/vs/socialpilot"],
  ["SocialBee", "/vs/socialbee"],
  ["Later", "/vs/later"],
] as const;

const comparison: Comparison = {
  name: "Publer",
  title: "Publer's price is a formula.",
  rest: "Zilfu's is $19.",
  lead: "Publer's bill is a calculator: $4–7 per social account plus $2–3 per member, with analytics and the API on Business. Zilfu is flat from $19/month for 10 accounts, with unlimited team members and everything included.",
  from: "Per account, per member",
  gist: {
    title: "Publer's price is a formula.",
    rest: "Zilfu's is a number.",
    body: "Multiply accounts and teammates, though, and the calculator takes over. Zilfu stays flat from $19. Bring the whole team, route posts through approvals, send clients branded reports and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "Publer takes network breadth, bulk tooling and the solo free plan. Zilfu takes flat pricing, team seats, approvals and the API.",
  disclaimer:
    "Published monthly rates as of June 2026: Professional $4 per account and $2 per extra member, Business $7 and $3; every 10th account is free, and annual billing is roughly two months free. The free plan covers 3 accounts with no X. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.publer.tier,
      total: bill.publer.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Four common setups, priced on both at June 2026 monthly rates.",
  reasons: {
    title: "When the calculator starts winning.",
    lead: "Agencies and multi-account teams outgrow per-account, per-member math fast.",
    items: reasons,
  },
  switching: "Let Publer publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
