import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a cheaper Vista Social alternative?",
    answer:
      "At the price points that matter, yes. Vista Social's entry plan is $79/month for 15 profiles and 3 users, with X (Twitter) as a $29/month add-on per connected X profile. Zilfu Pro is $19/month for 10 accounts, Growth is $39/month for 30, and Business is $79/month for up to 100, all with unlimited team members and X included. Vista Social is a broader suite (DMs, listening, review management), so it does more, at a metered price.",
  },
  {
    question: "Does Vista Social have a free plan in 2026?",
    answer:
      "No. Its current pricing page offers a 14-day trial and paid plans from $79/month. Zilfu plans start at $19/month for 10 connected accounts, with unlimited posts, team members and approvals.",
  },
  {
    question: "Why does Vista Social charge extra for X (Twitter)?",
    answer:
      "Since March 1, 2026, Vista Social bills X as an add-on at $29 per month per connected X profile, citing X API costs. Zilfu includes X publishing on every plan, at no extra charge.",
  },
  {
    question: "Can I connect multiple Instagram or TikTok accounts on each tool?",
    answer:
      "Both tools allow multiple accounts from the same network. Vista Social counts every account against its 15, 30 or 70 profile caps, and going past a cap means jumping to the next tier, $79 to $149. Zilfu counts accounts against flat plan totals of 10, 30, 100 or 300, any mix of networks.",
  },
  {
    question: "How do client approvals compare?",
    answer:
      "Vista Social offers single-stage approvals from its $79 Professional plan and multi-stage approvals from its $149 Advanced plan. Zilfu includes single-stage approvals on every plan from $19: posts hold in a pending state until a teammate or client approves, with unlimited client reviewers.",
  },
  {
    question: "What does Vista Social do that Zilfu does not?",
    answer:
      "Vista Social has a unified inbox with DM automation, review management, social listening, multi-stage approvals, white-labeling on its $349 Scale tier, a built-in AI assistant, and a longer network list: Google Business Profile, Bluesky, Reddit, Snapchat and Tumblr. Zilfu doesn't do those, though it has a comment inbox for Threads, Instagram and Facebook and branded client report links on every plan. It focuses on scheduling, approvals, analytics and multi-account publishing at a flat price.",
  },
];

export function meta() {
  return compareMeta({
    title: "Vista Social Alternative — 100 Accounts for $79, X Included, Unlimited Users | Zilfu",
    description:
      "A Vista Social alternative without seat caps or a $29/mo X add-on. For the same $79, Vista Social includes 15 profiles and 3 users; Zilfu Business includes 100 accounts, unlimited team members, X and approvals.",
    path: "/vs/vista-social",
    name: "Vista Social alternative",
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
      ["Entry price", "$19 / month, 10 accounts", "$79 / month, 15 profiles", "zilfu"],
      ["Accounts at $79 / month", "Up to 100, any mix", "15, then the $149 tier", "zilfu"],
      ["X (Twitter)", "Included", "$29 / month per X profile", "zilfu"],
      ["Team members", "Unlimited", "3, 6 or 10 by tier", "zilfu"],
    ],
  },
  {
    title: "Approvals & reporting",
    rows: [
      ["Approval workflow", "Every plan", "Single-stage from $79", "zilfu"],
      ["Multi-stage approvals", "None", "From $149", "rival"],
      ["Client reviewers", "Unlimited, free", "Count against seat caps", "zilfu"],
      ["Branded client reports", "Every plan", "Scale tier, $349 / month", "zilfu"],
    ],
  },
  {
    title: "Engagement & suite",
    rows: [
      ["Social inbox", "Comments, 3 networks", "Unified, with DM automation", "rival"],
      ["Review management", "None", "Yes", "rival"],
      ["Social listening", "None", "Yes", "rival"],
      ["AI content assistant", "None", "Yes", "rival"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Google Business, Bluesky, Reddit, Snapchat, Tumblr", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Self-serve, every plan", "Provisioned by a rep", "zilfu"],
      ["Webhooks", "Signed, every plan", "None", "zilfu"],
      ["MCP server for AI agents", "Hosted, every plan", "Hosted, every plan", null],
      ["Link in bio", "Included", "Custom domain from $149", "zilfu"],
    ],
  },
];

// Vista Social's monthly prices, as of June 2026.
//
// Profiles and users can't be added to a plan. Each X profile costs $29 more.
const vistaPlans = [
  { name: "Professional", price: 79, users: 3, profiles: 15 },
  { name: "Advanced", price: 149, users: 6, profiles: 30 },
  { name: "Scale", price: 349, users: 10, profiles: 70 },
];

const X_ADDON = 29;

// Common setups, on the smallest plan that fits.
const scenarios = [
  { who: "Solo marketer", setup: "1 person, 8 accounts, 1 on X", people: 1, accounts: 8, x: 1 },
  {
    who: "Small agency",
    setup: "3 people, 15 accounts, 2 on X",
    people: 3,
    accounts: 15,
    x: 2,
  },
  {
    who: "Growing team",
    setup: "4 people, 15 accounts, 2 on X",
    people: 4,
    accounts: 15,
    x: 2,
  },
  {
    who: "Agency",
    setup: "8 people, 40 accounts, 5 on X",
    people: 8,
    accounts: 40,
    x: 5,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const vista =
    vistaPlans.find((candidate) => {
      return candidate.users >= scenario.people && candidate.profiles >= scenario.accounts;
    }) ?? vistaPlans[vistaPlans.length - 1];

  const total = vista.price + scenario.x * X_ADDON;

  const plan = planFor(scenario.accounts);

  return {
    vista: { tier: vista.name, total },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Accounts",
    figure: "Same $79, 6× the accounts",
    body: "Zilfu Business holds up to 100 accounts, any mix of networks, for what Vista Social charges for 15 profiles and 3 seats.",
    rival: "15 profiles at $79; profile 16 forces the $149 Advanced tier.",
  },
  {
    label: "X add-on",
    figure: "X isn't an upsell",
    body: "Post to X on every plan at no extra charge. Five client X accounts save $145/month on the add-on alone.",
    rival: "$29/mo per connected X profile since March 1, 2026.",
  },
  {
    label: "Approvals",
    figure: "Sign-off from $19",
    body: "Hold posts until a teammate or client approves, on every plan, with reviewers that never touch a cap.",
    rival: "single-stage approvals need $79/mo; multi-stage needs $149/mo.",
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
  ["Agorapulse", "/vs/agorapulse"],
  ["Hootsuite", "/vs/hootsuite"],
  ["Metricool", "/vs/metricool"],
] as const;

const comparison: Comparison = {
  name: "Vista Social",
  title: "$79 buys 15 accounts on Vista Social.",
  rest: "It buys 100 on Zilfu.",
  lead: "Vista Social's entry plan is $79/month for 15 profiles and 3 users, and posting to X costs another $29/month per X profile. Zilfu Business is the same $79 for up to 100 accounts, with unlimited team members and X included.",
  from: "From $79 / month + X",
  gist: {
    title: "Vista Social is a command center.",
    rest: "Zilfu is the flat-rate scheduler.",
    body: "Vista Social meters profiles, seats and even X. Zilfu counts one thing: accounts. Bring the whole team, route posts through approvals, send clients branded reports and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "Vista Social takes DMs, reviews, listening and network breadth. Zilfu takes price per account, the team model, X and the API.",
  disclaimer:
    "Published rates as of June 2026: Professional $79/month (15 profiles, 3 users), Advanced $149 (30 profiles, 6 users, multi-stage approvals) and Scale $349 (70 profiles, 10 users, white-label). X is $29/month per connected X profile since March 1, 2026, and listening beyond owned profiles is $75/month. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.vista.tier,
      total: bill.vista.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 3,
  billNote: "Four common setups, priced on both at June 2026 rates, X add-ons included.",
  reasons: {
    title: "A scheduler, not three meters.",
    lead: "Profile caps, seat tiers and the X add-on add up fast.",
    items: reasons,
  },
  switching: "Let Vista Social publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
