import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "How much does a second Instagram account cost on Later vs Zilfu?",
    answer:
      "On Later, a second Instagram account needs a second social set. Starter ($25/mo) includes one set and can't buy add-ons, so you're forced up to Growth at $50/mo: a +$25/mo jump for one account. On Growth or Scale, extra sets cost roughly $11–15/mo each. On Zilfu, a second Instagram account costs nothing extra; it just counts toward your plan's pool (10 on Pro, 30 on Growth, 100 on Business, 300 on Scale).",
  },
  {
    question: "What is a Later social set and why does it matter for agencies?",
    answer:
      "A social set is Later's billing unit: one profile per network, bundled together. It works fine for a single brand, but agencies hit it immediately. A client with 3 Facebook Pages needs 3 social sets (the $110/mo Scale tier, or Growth plus paid add-ons), with the other network slots in each set going to waste. Zilfu has no set concept: any mix of accounts shares one flat pool.",
  },
  {
    question: "Does Later have a free plan in 2026?",
    answer:
      "Later's help center describes a limited Free plan, with one user and 12 posts a month per profile. Its pricing page doesn't show it, and only offers paid plans with a 14-day trial. Zilfu plans start at $19/month for 10 connected accounts, with unlimited posts, team members, and approvals.",
  },
  {
    question: "Does Later still support X (Twitter)?",
    answer:
      "No. Later ended X support on August 28, 2025, including for customers midway through paid annual plans. Zilfu publishes and schedules to X on every plan.",
  },
  {
    question: "Are approvals included on Later's cheapest plan?",
    answer:
      "No. Later's Starter plan has no approval workflows and is capped at one user. Approvals start at Growth ($50/mo), and anyone who reviews posts needs a paid seat. Zilfu includes approval workflows, internal and client-visible comments, and unlimited reviewers on every plan from $19.",
  },
  {
    question: "Does Later have an API?",
    answer:
      "No. Later has no public API, no webhooks, and no MCP server at any price. Zilfu ships a full REST API with personal access tokens, webhooks for publish, fail and schedule events, and a hosted MCP server for AI agents on every plan.",
  },
  {
    question: "What does Later's 30-posts-per-profile limit mean in practice?",
    answer:
      "On Starter, each profile can publish at most 30 posts a month: one a day and you're done, before counting stories or experiments. Growth raises it to 180; only Scale ($110/mo) is unlimited. Every Zilfu plan has unlimited posts; only connected-account capacity changes between tiers.",
  },
  {
    question: "What does Zilfu not have that Later does?",
    answer:
      "Honestly: Later's visual Instagram grid planner is best-in-class and Zilfu doesn't have one. Later publishes to Snapchat, which Zilfu doesn't plan to add, its Linkin.bio is deeper than Zilfu's Link in Bio, and Later Influence plus the Mavely creator network have no Zilfu equivalent. If those are core to your workflow, Later may be worth it. If flat pricing, approvals, X and an API are, Zilfu does it for less.",
  },
];

export function meta() {
  return compareMeta({
    title: "Later Alternative — No Social Sets, Flat Plans from $19/mo | Zilfu",
    description:
      "Compare Later alternatives. Later meters social sets, one profile per network, so a second Instagram account costs +$25/mo. Zilfu is flat from $19 for 10 accounts in any mix, with approvals, X and an API.",
    path: "/vs/later",
    name: "Later alternative",
    published: "2026-06-10",
    modified: "2026-12-28",
    faq,
  });
}

// Each row ends with the winner, or null for a tie.
const table: Comparison["table"] = [
  {
    title: "Account model",
    rows: [
      ["Accounts per network", "Any mix, one pool", "One per network per set", "zilfu"],
      ["2nd Instagram account", "No extra cost", "+$25 / month tier jump", "zilfu"],
      ["A client's 3 Facebook Pages", "3 of 10 Pro slots", "3 social sets, Scale tier", "zilfu"],
      ["Add capacity on entry plan", "Upgrade anytime", "Not on Starter", "zilfu"],
    ],
  },
  {
    title: "Pricing & limits",
    rows: [
      ["Pricing model", "Flat tiers", "Social sets, per tier", "zilfu"],
      ["Entry price", "$19 / month", "$25 / month", "zilfu"],
      ["Post limits", "Unlimited", "30 / profile / month on Starter", "zilfu"],
      ["AI credits", "No credit meters", "5–100 / month, expire", "zilfu"],
    ],
  },
  {
    title: "Team & approvals",
    rows: [
      ["Team members", "Unlimited", "1–4 by tier, then per seat", "zilfu"],
      ["Approval workflow", "Every plan", "Growth+ at $50 / month", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Paid seat each", "zilfu"],
      ["Workspaces", "Unlimited", "Social sets, capped by tier", "zilfu"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest", "Yes", "Yes", null],
      ["X", "Yes", "Dropped Aug 2025", "zilfu"],
      ["YouTube", "Yes", "Yes", null],
      ["Snapchat", "No", "Yes", "rival"],
    ],
  },
  {
    title: "Content & analytics",
    rows: [
      ["Visual Instagram grid planner", "None", "Best-in-class", "rival"],
      ["Link in bio", "Included", "Linkin.bio, deeper", "rival"],
      ["Influencer marketing", "None", "Later Influence + Mavely", "rival"],
      ["Analytics", "Unified across networks", "Strong on IG and TikTok", null],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "None", "zilfu"],
      ["Webhooks", "Every plan", "None", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "None", "zilfu"],
    ],
  },
];

// Later's monthly prices, as of June 2026. A set has one profile per network, so the
// network with the most accounts decides how many are needed.
const laterPlans = [
  { name: "Starter", price: 25, sets: 1, approvals: false },
  { name: "Growth", price: 50, sets: 2, approvals: true },
  { name: "Scale", price: 110, sets: 6, approvals: true },
];

// Common setups. `sets` is the most accounts on one network.
const scenarios = [
  {
    who: "Solo creator",
    setup: "Instagram, TikTok, Pinterest and Threads, one of each",
    accounts: 4,
    sets: 1,
    approvals: false,
  },
  {
    who: "Two-brand creator",
    setup: "2 Instagram accounts, 2 TikToks and a Pinterest",
    accounts: 5,
    sets: 2,
    approvals: false,
  },
  {
    who: "Client with several Pages",
    setup: "3 Facebook Pages and 2 Instagram accounts, approvals",
    accounts: 5,
    sets: 3,
    approvals: true,
  },
  {
    who: "Small agency",
    setup: "6 clients, an Instagram and a Facebook Page each, approvals",
    accounts: 12,
    sets: 6,
    approvals: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const later =
    laterPlans.find((candidate) => {
      return candidate.sets >= scenario.sets && (!scenario.approvals || candidate.approvals);
    }) ?? laterPlans[laterPlans.length - 1];

  const plan = planFor(scenario.accounts);

  return {
    later,
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "X support",
    figure: "Dropped August 2025",
    body: "Later ended X publishing midway through paid years for annual subscribers, with no reported refunds or credits.",
    source: "Later help center",
  },
  {
    label: "Customer rating",
    figure: "1.3 out of 5",
    body: "Later's Trustpilot score across 329 reviews, dominated by unexpected renewals, denied refunds and cancellation friction.",
    source: "Trustpilot, June 2026",
  },
  {
    label: "Post cap",
    figure: "30 posts a month",
    body: "Per profile on Later Starter, which also allows exactly one user, no approvals and no add-on sets.",
    source: "later.com/pricing, June 2026",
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
    title: "Cancel Later",
    body: "Cancel from a desktop browser before your renewal date, and keep the confirmation email.",
    time: "~1 minute",
  },
];

const others = [
  ["Buffer", "/vs/buffer"],
  ["Hootsuite", "/vs/hootsuite"],
  ["Planoly", "/vs/planoly"],
  ["Metricool", "/vs/metricool"],
] as const;

const comparison: Comparison = {
  name: "Later",
  title: "A second Instagram doubles your Later bill.",
  rest: "On Zilfu, ten accounts cost $19.",
  lead: "On Later a second Instagram account means a second social set, and a jump from $25 to $50 a month. Zilfu is flat from $19 for 10 accounts in any mix, with approvals, X and an API.",
  from: "From $25 / month",
  gist: {
    title: "Later prices networks.",
    rest: "Zilfu prices accounts.",
    body: "A Later social set holds one profile per network, so every second brand, client or region on the same network buys another set. On Zilfu an account is just an account. Connect as many per network as you need, bring the whole team, route posts through approvals, report with analytics and automate it with the API.",
  },
  table,
  verdict:
    "Later takes visual planning and Snapchat. Zilfu takes the account model, pricing, approvals and automation.",
  disclaimer:
    "Published rates as of June 2026, monthly billing. Later Starter is $25, Growth $50 and Scale $110 a month; annual billing is 25% less and still metered by social set. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.later.name,
      total: bill.later.price,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Four common setups, priced on both at June 2026 rates.",
  reasons: { title: "Why people leave. On the record.", items: reasons },
  switching: "Let Later publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
  articles: [["eight Later alternatives", "/blog/best-later-alternatives"]],
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
