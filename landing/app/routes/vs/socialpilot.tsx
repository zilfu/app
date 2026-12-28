import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Does SocialPilot have a free plan?",
    answer:
      "No. SocialPilot offers a 14-day trial, then its plans start at $30/month for 7 accounts and 1 user. Zilfu plans start at $19/month for 10 connected accounts, with unlimited posts, team members and approvals.",
  },
  {
    question: "Which SocialPilot plan includes client approvals?",
    answer:
      "Client approvals start on SocialPilot's Premium tier at $100/month, which also unlocks white-label reports and bulk scheduling. Zilfu includes approvals on every plan, with a pending state, request-changes notes and client reviewers at no extra cost.",
  },
  {
    question: "How are extra accounts and users billed on SocialPilot?",
    answer:
      "Each tier includes a fixed allowance (7, 15, 25 or 50 accounts and 1, 3, 6 or unlimited users); beyond that, extra social accounts are $4/month each and extra users $5/month each. Zilfu uses flat tiers (Pro $19/mo for 10 accounts, Growth $39/mo for 30, Business $79/mo for 100) with unlimited team members and no add-on line items.",
  },
  {
    question: "Does SocialPilot have an API?",
    answer:
      "API access is reserved for SocialPilot's Enterprise plan, arranged through sales. Zilfu ships a full REST API with personal access tokens, webhooks with signing secrets, and a hosted MCP server on every plan.",
  },
  {
    question: "Can I connect multiple accounts from the same network?",
    answer:
      "Both tools allow it. On SocialPilot every connected account counts against your tier's cap (7, 15, 25 or 50), and each account past it is $4/month. A Zilfu workspace holds as many accounts per network as you connect, up to your plan's flat total: 10 on Pro, 30 on Growth, 100 on Business, 300 on Scale.",
  },
  {
    question: "What does SocialPilot do that Zilfu does not?",
    answer:
      "SocialPilot has a full white-label dashboard on your own domain, DMs and review management in its inbox, bulk CSV scheduling up to 500 posts, built-in AI content, and it publishes to Bluesky and Google Business Profile. Zilfu doesn't do those: its branded client reports are share links, not a dashboard clients log into, and its inbox covers comments on Threads, Instagram and Facebook. It focuses on scheduling, approvals, analytics and multi-account publishing at a flat price.",
  },
];

export function meta() {
  return compareMeta({
    title: "SocialPilot Alternative — Approvals on Every Plan, No Add-On Math | Zilfu",
    description:
      "A SocialPilot alternative without the $100/mo approvals tier or per-account add-ons. Zilfu is flat from $19/mo with approvals, unlimited team members and the REST API; SocialPilot bills $4 per extra account and $5 per extra user.",
    path: "/vs/socialpilot",
    name: "SocialPilot alternative",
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
      ["Pricing model", "Flat tiers", "4 tiers + per-account and per-user add-ons", "zilfu"],
      ["Entry price", "$19 / month, 10 accounts", "$30 / month, 7 accounts", "zilfu"],
      ["Team members", "Unlimited", "1, 3, 6 by tier, then $5 / user", "zilfu"],
      ["Extra accounts", "Next flat tier", "$4 / month each", "zilfu"],
      ["100 accounts", "$79 / month", "≈$400 / month", "zilfu"],
    ],
  },
  {
    title: "Approvals & reporting",
    rows: [
      ["Approval workflow", "Every plan", "Premium+ at $100 / month", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Free approvers on Premium+", "zilfu"],
      ["Branded client reports", "Every plan", "Premium+", "zilfu"],
      ["White-label client dashboard", "None", "Ultimate at $200 / month", "rival"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Bluesky, Google Business", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Engagement & content",
    rows: [
      ["Social inbox", "Comments, 3 networks", "Comments, DMs, reviews", "rival"],
      ["Bulk CSV scheduling", "None", "Up to 500 posts, Premium+", "rival"],
      ["Built-in AI content", "None", "Yes", "rival"],
      ["Per-account analytics", "Yes", "Yes", null],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "Enterprise only", "zilfu"],
      ["Webhooks", "Signed, every plan", "None", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "Hosted, every plan", null],
    ],
  },
];

// SocialPilot's monthly prices, as of June 2026. Extra accounts cost $4 and extra users
// $5.
const socialpilotPlans = [
  { name: "Essentials", price: 30, accounts: 7, users: 1, approvals: false },
  { name: "Standard", price: 50, accounts: 15, users: 3, approvals: false },
  { name: "Premium", price: 100, accounts: 25, users: 6, approvals: true },
  { name: "Ultimate", price: 200, accounts: 50, users: Infinity, approvals: true },
];

const EXTRA_ACCOUNT = 4;

const EXTRA_USER = 5;

// Common setups, on the cheapest plan with the extras included.
const scenarios = [
  {
    who: "Solo creator",
    setup: "1 person, 10 accounts",
    people: 1,
    accounts: 10,
    approvals: false,
  },
  { who: "Small team", setup: "3 people, 10 accounts", people: 3, accounts: 10, approvals: false },
  {
    who: "Agency with client sign-off",
    setup: "5 people, 30 accounts, approvals",
    people: 5,
    accounts: 30,
    approvals: true,
  },
  {
    who: "Growing agency",
    setup: "8 people, 100 accounts, approvals",
    people: 8,
    accounts: 100,
    approvals: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const socialpilot = socialpilotPlans
    .filter((candidate) => {
      return !scenario.approvals || candidate.approvals;
    })
    .map((candidate) => {
      const accounts = Math.max(0, scenario.accounts - candidate.accounts);
      const users = Math.max(0, scenario.people - candidate.users);

      return {
        name: candidate.name,
        total: candidate.price + accounts * EXTRA_ACCOUNT + users * EXTRA_USER,
      };
    })
    .reduce((cheapest, candidate) => {
      return candidate.total < cheapest.total ? candidate : cheapest;
    });

  const plan = planFor(scenario.accounts);

  return {
    socialpilot: { tier: socialpilot.name, total: socialpilot.total },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Approvals",
    figure: "Sign-off without the $100 tier",
    body: "Hold posts until a teammate or client approves, on every plan from $19, with unlimited client reviewers.",
    rival: "client approvals start at Premium, $100/mo.",
  },
  {
    label: "Pricing",
    figure: "Flat, not add-on math",
    body: "$19/mo covers 10 accounts and unlimited teammates; $39 covers 30 and $79 covers 100. No line items creeping onto the invoice.",
    rival: "$30 buys 7 accounts and 1 user; extras run $4/account and $5/user every month.",
  },
  {
    label: "API",
    figure: "Automation on every plan",
    body: "A full REST API, signed webhooks and a hosted MCP server. Build integrations without a sales call.",
    rival: "API access is Enterprise-only.",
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
  ["Sendible", "/vs/sendible"],
  ["Publer", "/vs/publer"],
  ["Buffer", "/vs/buffer"],
  ["Hootsuite", "/vs/hootsuite"],
  ["Vista Social", "/vs/vista-social"],
] as const;

const comparison: Comparison = {
  name: "SocialPilot",
  title: "Client approvals start at $100 a month on SocialPilot.",
  rest: "Here, at $19.",
  lead: "SocialPilot gates client approvals behind its $100/month Premium tier and bills $4 per extra account and $5 per extra user. Zilfu is flat from $19/month, with approvals, unlimited team members and the API included.",
  from: "From $30 / month + add-ons",
  gist: {
    title: "SocialPilot is a feature ladder.",
    rest: "Zilfu is one flat plan.",
    body: "Inbox at $50, approvals at $100, white-label at $200, the API on a sales call. Zilfu ships one feature set from $19. Bring the whole team, route posts through approvals, send clients branded reports and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "SocialPilot takes its white-label dashboard, DMs, reviews and bulk tools. Zilfu takes price, team model, approvals and the API.",
  disclaimer:
    "Published monthly rates as of June 2026: Essentials $30, Standard $50, Premium $100 and Ultimate $200, with 7, 15, 25 or 50 accounts and 1, 3, 6 or unlimited users; extra accounts $4/month and extra users $5/month. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.socialpilot.tier,
      total: bill.socialpilot.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 2,
  billNote: "Four common setups, priced on both at June 2026 rates, add-ons included.",
  reasons: {
    title: "Every feature, from Pro.",
    lead: "Collaboration shouldn't mean climbing a four-step ladder.",
    items: reasons,
  },
  switching: "Let SocialPilot publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
