import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Does Hootsuite have a free plan in 2026?",
    answer:
      "No. Hootsuite killed its free plan in March 2023 and has not brought it back. The cheapest way in is now Essentials, at $69 per month billed annually, for one person and five accounts. Zilfu plans start at $19/month for 10 connected accounts, with unlimited posts, team members, and approvals.",
  },
  {
    question: "How much does Hootsuite cost per user?",
    answer:
      "As of December 2026, Hootsuite Standard is $99 per user per month, Professional $199 and Advanced $399, all billed annually: roughly $1,188, $2,388 and $4,788 per person per year. Essentials is $69 per month for a single user with five accounts, and Enterprise is custom-priced. Zilfu's plans are flat regardless of team size: $19/mo for 10 accounts, $39/mo for 30, $79/mo for 100, $179/mo for 300.",
  },
  {
    question: "Does Hootsuite charge for extra team members?",
    answer:
      "Yes. Every additional user costs the full plan price again, with no bundled team discount: a second person on Standard is another $99/month, on Advanced another $399/month. Zilfu includes unlimited team members on every plan.",
  },
  {
    question: "Which Hootsuite plan has approval workflows?",
    answer:
      "Approval workflows are only available on Hootsuite Advanced ($399/user/mo) and Enterprise. On Zilfu, approvals are included on every plan, along with internal and client-visible comments and approve-only client reviewers who never need a paid seat.",
  },
  {
    question: "Does Hootsuite have a free trial?",
    answer:
      "Yes, for 14 days. During the trial you can only publish a limited number of posts per day, and bulk scheduling is off. Zilfu's trial is 7 days of Pro without a card, and plans start at $19/month and can be cancelled anytime.",
  },
  {
    question: "Can I manage multiple Facebook Pages or Instagram accounts in one plan?",
    answer:
      "Both tools allow it. The difference is the meter: on Hootsuite Standard each Page or profile counts against a 10-account cap per $99 user, so one multi-page client can nearly exhaust it. On Zilfu each account counts against your plan's pool (10 on Pro, 30 on Growth, 100 on Business, 300 on Scale) at one flat price.",
  },
  {
    question: "Does Hootsuite have an API?",
    answer:
      "Yes, but access requires developer-account approval and practical use is effectively tied to Enterprise plans. Zilfu ships a full REST API with personal access tokens, webhooks, and a hosted MCP server for AI agents on every plan.",
  },
  {
    question: "Will I lose my scheduled posts when I leave Hootsuite?",
    answer:
      "Anything Hootsuite hasn't published yet stays inside Hootsuite until you cancel. You can let those posts go out and switch fresh, or rebuild the queue in Zilfu in a few minutes. Already-published posts keep living on each social platform either way.",
  },
  {
    question: "Does Zilfu support every network Hootsuite does?",
    answer:
      "Not yet, honestly. Zilfu covers Instagram, TikTok, YouTube, LinkedIn, Threads, Pinterest, Facebook, and X. Hootsuite additionally supports Bluesky, WhatsApp (inbox), Google Business Profile, and Reddit, plus DMs in its inbox and Talkwalker-powered listening Zilfu doesn't have. If those are core to your workflow, Hootsuite may be worth its price. If scheduling, approvals, and reporting are, Zilfu does it for a fraction.",
  },
];

export function meta() {
  return compareMeta({
    title: "Hootsuite Alternative — No Per-Seat Pricing, Flat Plans from $19/mo | Zilfu",
    description:
      "Compare Hootsuite alternatives. Hootsuite charges per user with no free plan. Zilfu plans are flat from $19 with unlimited teammates and approvals; API and MCP are included on every plan.",
    path: "/vs/hootsuite",
    name: "Hootsuite alternative",
    published: "2026-06-10",
    modified: "2026-12-28",
    faq,
  });
}

// Each row ends with the winner, or null for a tie.
const table: Comparison["table"] = [
  {
    title: "Pricing & limits",
    rows: [
      ["Pricing model", "Flat tiers", "Per user, per tier", "zilfu"],
      ["Entry price", "$19 / month", "$69 / month, 1 user", "zilfu"],
      ["Extra teammates", "Never charged", "Full price per seat", "zilfu"],
      ["Accounts on entry plan", "10 for $19", "5 for $69", "zilfu"],
      ["Free trial", "7 days, no card", "14 days, daily post limits", null],
    ],
  },
  {
    title: "Team & approvals",
    rows: [
      ["Team members", "Unlimited", "Paid per seat", "zilfu"],
      ["Approval workflow", "Every plan", "Advanced+ at $399 / user", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Paid seat each", "zilfu"],
      ["Workspaces", "Unlimited", "Tier dependent", "zilfu"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Bluesky, Google Business, Reddit", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Engagement & analytics",
    rows: [
      ["Social inbox", "Comments, 3 networks", "Comments and DMs", "rival"],
      ["Social listening", "None", "Talkwalker", "rival"],
      ["Per-account analytics", "Yes", "Yes", null],
      ["Branded client reports", "Every plan", "Advanced+", "zilfu"],
      ["Custom report builder", "None", "Advanced+", "rival"],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "Enterprise in practice", "zilfu"],
      ["Webhooks", "Every plan", "Via Enterprise API", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "One per product", null],
      ["Zapier, n8n, Make", "Via API", "Native apps", "rival"],
    ],
  },
];

// Hootsuite's prices per user, billed annually, as of December 2026.
const STANDARD = 99;

const ADVANCED = 399;

// Common setups. Approvals need Advanced.
const scenarios = [
  {
    who: "Solo creator",
    setup: "1 person, 10 accounts",
    people: 1,
    accounts: 10,
    approvals: false,
  },
  { who: "Small team", setup: "5 people, 10 accounts", people: 5, accounts: 10, approvals: false },
  {
    who: "Agency",
    setup: "5 teammates and 2 client reviewers, 15 accounts, approvals",
    people: 7,
    accounts: 15,
    approvals: true,
  },
  {
    who: "In-house team",
    setup: "12 people, 100 accounts, approvals",
    people: 12,
    accounts: 100,
    approvals: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const advanced = scenario.approvals;
  const seat = advanced ? ADVANCED : STANDARD;

  const plan = planFor(scenario.accounts);

  return {
    hootsuite: { tier: advanced ? "Advanced" : "Standard", total: scenario.people * seat },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Free plan",
    figure: "Gone since March 2023",
    body: "Existing users got 30 days to upgrade or lose access. The cheapest way in is now $69 a month for one person.",
    source: "Widely reported; cited in G2 reviews",
  },
  {
    label: "Customer rating",
    figure: "1.5 out of 5",
    body: "Hootsuite's Trustpilot score across 540+ reviews, dominated by surprise renewals and refused refunds.",
    source: "Trustpilot, 2024–2026",
  },
  {
    label: "Free trial",
    figure: "14 days, with limits",
    body: "Trial accounts can only publish a limited number of posts a day, and bulk scheduling is off.",
    source: "hootsuite.com/plans, December 2026",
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
    title: "Cancel Hootsuite",
    body: "Check the renewal date first: trials auto-convert and annual plans auto-renew.",
    time: "~1 minute",
  },
];

const others = [
  ["Buffer", "/vs/buffer"],
  ["Sprout Social", "/vs/sprout-social"],
  ["Later", "/vs/later"],
  ["Agorapulse", "/vs/agorapulse"],
] as const;

const comparison: Comparison = {
  name: "Hootsuite",
  title: "A team of five pays Hootsuite $495 a month.",
  rest: "Zilfu is $19.",
  lead: "Hootsuite charges teams from $99 per user and puts approvals on a $399-per-user plan. Zilfu is flat from $19/month, with unlimited teammates, approvals and client reviewers.",
  from: "From $69 / month",
  gist: {
    title: "Hootsuite prices people.",
    rest: "Zilfu prices accounts.",
    body: "On Hootsuite every teammate, freelancer and client who clicks approve is another seat at $99 to $399 a month. Zilfu is flat from $19. Bring the whole team, route posts through approvals, send clients branded reports and drive it all from the API. The bill only moves when your account count does.",
  },
  table,
  verdict: "Hootsuite takes channels and engagement. Zilfu takes pricing, teams and automation.",
  disclaimer:
    "Published rates as of December 2026. Hootsuite Essentials is $69/month for one user, Standard $99, Professional $199 and Advanced $399 per user/month, billed annually; Enterprise is custom. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.hootsuite.tier,
      total: bill.hootsuite.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Four common setups, priced on both at December 2026 rates.",
  reasons: { title: "Why teams leave. On the record.", items: reasons },
  switching: "Let Hootsuite publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
