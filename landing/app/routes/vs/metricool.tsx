import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Can Metricool connect two Facebook Pages (or two Instagram accounts) to one brand?",
    answer:
      "No. Metricool's help center is explicit: each brand can hold only one profile per social network. If a client runs 3 Facebook Pages (per country, language or location), each Page needs its own brand, using 3 of your plan's brand slots and splitting that client's calendar and analytics three ways. On Zilfu, one workspace holds all of a client's accounts, including several on the same network, at no extra charge.",
  },
  {
    question: "Does Metricool charge extra for X (Twitter)?",
    answer:
      "Yes. X is a +$10/mo (or $120/yr) add-on per connected X account, on Starter and Advanced alike, and it isn't available on the Free plan at all. Metricool doubled it from $5 on 13 July 2026, so an agency with 5 client X accounts now pays an extra $600/yr before posting anything. On Zilfu, X is included on every plan.",
  },
  {
    question: "Which Metricool plan has post approvals?",
    answer:
      "Only Advanced (from $53/mo annual, $67 monthly) and Custom. That's also where roles, permissions and the Client role live; on Free and Starter there's no approval workflow at all. Zilfu includes approvals, internal and client-visible comments, and unlimited reviewers on every plan from $19.",
  },
  {
    question: "Does Metricool have an API and MCP server?",
    answer:
      "Yes. Metricool's official MCP server works on every plan, including Free. Its API (with Zapier and Make integrations) is only on Advanced or Custom plans, so API access effectively starts at $53/mo. Zilfu ships its REST API, personal access tokens, webhooks and hosted MCP server on every plan.",
  },
  {
    question: "Is Metricool's free plan enough?",
    answer:
      "It's one of the better free tiers in the category, but know the limits: 1 brand, 20 posts per month, 30 days of analytics history, and no X or LinkedIn at all. Zilfu plans start at $19/month for 10 connected accounts, with unlimited posts, team members and approvals, plus X, LinkedIn, the REST API, webhooks and MCP.",
  },
  {
    question: "Is Metricool cheaper than Zilfu at scale?",
    answer:
      "No. Metricool's slider tops out around $210/mo for 50 brands on Advanced (annual billing), before X add-ons. Zilfu's Scale plan is $179/mo for 300 accounts with approvals, API, webhooks and MCP included, and since one workspace holds a whole client, you don't burn slots on same-network duplicates.",
  },
  {
    question: "What does Metricool have that Zilfu doesn't?",
    answer:
      "Honestly: a lot of analytics. Web analytics, competitor benchmarking up to 100 profiles, Looker Studio connections and unlimited history, plus an inbox that also covers DMs and Google reviews, ad reporting for Meta, Google and TikTok Ads, and more networks: Google Business Profile, Bluesky and Twitch. If you're analytics-first, Metricool earns its price. If you're a scheduling-and-approvals agency, you're paying for depth you may not use, while the brand model and add-ons charge you for what you do.",
  },
  {
    question: "How do I switch from Metricool to Zilfu?",
    answer:
      "Choose a Zilfu plan, connect your accounts through each platform's official sign-in, and schedule your next posts; there's nothing to export or import. Run both side by side, then cancel Metricool before its renewal date when you're ready to move.",
  },
];

export function meta() {
  return compareMeta({
    title: "Metricool Alternative — No Brand Slots, No $10 X Add-Ons | Zilfu",
    description:
      "Compare Metricool alternatives. Metricool gates approvals, roles and API behind Advanced and charges $10/mo per X account. Zilfu is flat from $19 for 10 accounts, with approvals, X, API and MCP included.",
    path: "/vs/metricool",
    name: "Metricool alternative",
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
      ["Accounts per network", "Any mix, one pool", "1 per network per brand", "zilfu"],
      ["A client's 3 Facebook Pages", "3 of 10 Pro slots", "3 separate brands", "zilfu"],
      ["2nd same-network account", "No extra cost", "One more brand slot", "zilfu"],
      ["Client calendar & analytics", "One workspace", "Split across brands", "zilfu"],
    ],
  },
  {
    title: "Pricing & add-ons",
    rows: [
      ["Pricing model", "Flat tiers", "Brand slider + add-ons", "zilfu"],
      ["X (Twitter)", "Included", "+$10 / month per account", "zilfu"],
      ["Entry price", "$19 / month, 10 accounts", "$25 / month, 5 brands", "zilfu"],
      ["Top tier", "$179 / month, 300 accounts", "≈$210 / month, 50 brands", "zilfu"],
      ["Free plan", "None", "1 brand, 20 posts, no X", "rival"],
    ],
  },
  {
    title: "Team & approvals",
    rows: [
      ["Approval workflow", "Every plan", "Advanced at $53–67 / month", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Client role, Advanced+", "zilfu"],
      ["Roles & permissions", "Every plan", "Advanced+", "zilfu"],
      ["Team members", "Unlimited", "Unlimited on Advanced+", "zilfu"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest", "Yes", "Yes", null],
      ["X", "Included", "Paid add-on", "zilfu"],
      ["YouTube", "Yes", "Yes", null],
      ["Google Business, Bluesky, Twitch", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Analytics, inbox & ads",
    rows: [
      ["Analytics", "Unified across networks", "Web, full history, Looker Studio", "rival"],
      ["Competitor analysis", "None", "Up to 100 profiles", "rival"],
      ["Social inbox", "Comments, 3 networks", "Comments, DMs, reviews", "rival"],
      ["Ad reporting", "None", "Meta, Google, TikTok Ads", "rival"],
      ["Branded client reports", "Every plan", "Custom plan", "zilfu"],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "Advanced+", "zilfu"],
      ["Webhooks", "Every plan", "None", "zilfu"],
      ["MCP server for AI agents", "Hosted, every plan", "Hosted, every plan", null],
    ],
  },
];

// Metricool's monthly prices, as of August 2026. A brand has one profile per network, and
// each X account costs extra.
const metricoolPlans = [
  { name: "Starter", price: 25, brands: 5, approvals: false },
  { name: "Starter", price: 45, brands: 10, approvals: false },
  { name: "Advanced", price: 67, brands: 15, approvals: true },
];

const X_ADDON = 10;

// Common setups. `brands` is one per client, plus one for each extra account on the same
// network. Free has no X.
const scenarios = [
  {
    who: "Solo creator",
    setup: "Instagram, TikTok, LinkedIn and X for one brand",
    accounts: 4,
    brands: 1,
    x: 1,
    approvals: false,
  },
  {
    who: "Client with several Pages",
    setup: "3 Facebook Pages, 2 Instagram accounts and an X account, approvals",
    accounts: 6,
    brands: 3,
    x: 1,
    approvals: true,
  },
  {
    who: "Small agency",
    setup: "5 clients, an Instagram and an X account each",
    accounts: 10,
    brands: 5,
    x: 5,
    approvals: false,
  },
  {
    who: "Growing agency",
    setup: "8 clients, 2 with a second Facebook Page, 20 accounts with 4 on X, approvals",
    accounts: 20,
    brands: 10,
    x: 4,
    approvals: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const metricool =
    metricoolPlans.find((candidate) => {
      return candidate.brands >= scenario.brands && (!scenario.approvals || candidate.approvals);
    }) ?? metricoolPlans[metricoolPlans.length - 1];

  const total = metricool.price + scenario.x * X_ADDON;

  const plan = planFor(scenario.accounts);

  return {
    metricool: { tier: metricool.name, total },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Brand model",
    figure: "1 profile per network",
    body: "Per brand. Metricool's help center says each extra Facebook Page needs its own brand, splitting one client across slots.",
    source: "help.metricool.com, June 2026",
  },
  {
    label: "X add-on",
    figure: "+$10 a month",
    body: "Per connected X account, on Starter and Advanced alike, doubled from $5 in July 2026. Five client X accounts: +$600 a year.",
    source: "Metricool help center, August 2026",
  },
  {
    label: "Approvals and API",
    figure: "From $53 a month",
    body: "Advanced, billed annually ($67 monthly), is the cheapest plan with approvals, roles, client access or an API token.",
    source: "metricool.com/pricing, August 2026",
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
    body: "Each network's official sign-in, including a client's second and third account on the same network.",
    time: "~30 seconds each",
  },
  {
    title: "Cancel Metricool",
    body: "Auto-renewals are a recurring complaint. Cancel before your renewal date and keep the confirmation email.",
    time: "~1 minute",
  },
];

const others = [
  ["Buffer", "/vs/buffer"],
  ["Hootsuite", "/vs/hootsuite"],
  ["Later", "/vs/later"],
  ["Sendible", "/vs/sendible"],
] as const;

const comparison: Comparison = {
  name: "Metricool",
  title: "On Metricool, a second Facebook Page is a second brand.",
  rest: "On Zilfu it's just an account.",
  lead: "On Metricool a client's second Facebook Page costs a brand slot, X is $10 a month per account, and approvals start on Advanced. Zilfu is flat from $19 for 10 accounts in any mix, with all three included.",
  from: "From $25 / month + add-ons",
  gist: {
    title: "Metricool prices brands.",
    rest: "Zilfu prices accounts.",
    body: "A Metricool brand holds one profile per network, X is billed per account, and collaboration waits for Advanced. On Zilfu one workspace holds the whole client. Connect several accounts per network, bring the team, route posts through approvals, send branded reports and automate it with the API.",
  },
  table,
  verdict:
    "Metricool takes analytics, inbox, ads and network breadth. Zilfu takes the account model, pricing, approvals and automation.",
  disclaimer:
    "Published rates as of August 2026. Metricool Starter is $25/month ($20 annual) for 5 brands, Advanced $67/month ($53 annual) for 15, scaling to about $210/month at 50 brands; X is +$10/month per connected account on paid plans. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.metricool.tier,
      total: bill.metricool.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Four common setups, priced on both at August 2026 monthly rates, X add-ons included.",
  reasons: { title: "Why agencies leave. On the record.", items: reasons },
  switching: "Run both side by side, then cancel Metricool when you're ready.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
