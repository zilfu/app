import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a cheaper Sprout Social alternative?",
    answer:
      "For scheduling, approvals and multi-account publishing, yes, by a wide margin. Sprout Social charges per seat (about $199 per user per month on Standard, as of 2026), while Zilfu is one flat plan from $19/month with unlimited team members. Sprout is a broader enterprise suite, so the real question is whether you need enterprise listening and a DM inbox, or scheduling and approvals.",
  },
  {
    question: "Does Zilfu charge per seat like Sprout?",
    answer:
      "No. Every Zilfu plan includes unlimited team members and unlimited workspaces. Your price is set by the number of connected social accounts, not by how many people use it. Sprout bills the full tier price for every user, so a three-person team on Sprout Standard is roughly $597/month.",
  },
  {
    question: "Are approvals included, or gated like on Sprout?",
    answer:
      "Included on every Zilfu plan, starting with the $19 Pro plan. Sprout reserves its multi-step approval workflow for the Professional tier (about $299 per seat per month) and external (client) approvers for the Advanced tier.",
  },
  {
    question: "What does Sprout Social do that Zilfu does not?",
    answer:
      "Sprout is a full enterprise suite: DMs and reviews in a unified Smart Inbox, social listening across the open web, premium analytics, CRM and helpdesk integrations (Salesforce, Zendesk), employee advocacy, SSO and review management. It also publishes to Bluesky and WhatsApp. Zilfu doesn't do these. It has its own comment inbox for Threads, Instagram and Facebook on every plan, and focuses on scheduling, approvals, analytics and multi-account publishing at a flat price.",
  },
  {
    question: "Which networks does Zilfu support versus Sprout?",
    answer:
      "Zilfu supports Instagram, TikTok, YouTube, LinkedIn, Threads, Pinterest, Facebook and X. Sprout supports those plus Bluesky, WhatsApp, and review sources like Google Business Profile and Yelp. If those extra networks or review management are core to your work, Sprout covers more ground today.",
  },
  {
    question: "Can I manage multiple accounts on the same network?",
    answer:
      "Yes, on any Zilfu plan: a workspace holds as many accounts per network as you connect. On Sprout, each profile counts toward a cap (5 on Standard), and going past it means upgrading to Professional at $299 per seat.",
  },
];

export function meta() {
  return compareMeta({
    title: "Sprout Social Alternative — Scheduling + Approvals Without Per-Seat Pricing | Zilfu",
    description:
      "A Sprout Social alternative for scheduling, approvals and multi-account publishing without per-seat pricing. Zilfu is flat from $19/mo with unlimited team members and approvals; Sprout charges from $199 a seat.",
    path: "/vs/sprout-social",
    name: "Sprout Social alternative",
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
      ["Pricing model", "Flat tiers", "Per seat, per tier", "zilfu"],
      ["Entry price", "$19 / month", "$199 / seat / month", "zilfu"],
      ["Team members", "Unlimited", "Paid per seat", "zilfu"],
      ["Profiles on entry plan", "10 accounts", "5, until Professional", "zilfu"],
    ],
  },
  {
    title: "Approvals",
    rows: [
      ["Approval workflow", "Every plan", "Professional at $299 / seat", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Advanced, up to 3", "zilfu"],
      ["Workspaces", "Unlimited", "Tier dependent", "zilfu"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Bluesky, WhatsApp", "Not yet", "Yes", "rival"],
      ["Reviews (Google, Yelp)", "None", "Yes", "rival"],
    ],
  },
  {
    title: "Engagement & enterprise",
    rows: [
      ["Social inbox", "Comments, 3 networks", "Smart Inbox with DMs", "rival"],
      ["Social listening", "None", "Yes", "rival"],
      ["CRM and helpdesk", "None", "Salesforce, Zendesk", "rival"],
      ["SSO and employee advocacy", "None", "Yes", "rival"],
      ["Per-account analytics", "Yes", "Yes", null],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "Advanced+", "zilfu"],
      ["Webhooks", "Every plan", "Via Advanced API", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "ChatGPT only, TikTok results", "zilfu"],
    ],
  },
];

// Sprout's prices per user, billed annually, as of June 2026.
const STANDARD = 199;

const PROFESSIONAL = 299;

const ADVANCED = 399;

// Common setups. Approvals or more than 5 profiles need Professional, and approvals by
// clients need Advanced.
const scenarios = [
  { who: "Solo marketer", setup: "1 person, 5 accounts", people: 1, accounts: 5, approvals: false },
  { who: "Small team", setup: "3 people, 5 accounts", people: 3, accounts: 5, approvals: false },
  {
    who: "Team with sign-off",
    setup: "4 people, 10 accounts, internal approvals",
    people: 4,
    accounts: 10,
    approvals: true,
  },
  {
    who: "Agency",
    setup: "5 teammates, 40 accounts, clients approve posts",
    people: 5,
    accounts: 40,
    approvals: true,
    clients: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const tier =
    "clients" in scenario && scenario.clients
      ? { name: "Advanced", seat: ADVANCED }
      : scenario.approvals || scenario.accounts > 5
        ? { name: "Professional", seat: PROFESSIONAL }
        : { name: "Standard", seat: STANDARD };

  const plan = planFor(scenario.accounts);

  return {
    sprout: { tier: tier.name, total: scenario.people * tier.seat },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Pricing",
    figure: "Flat, not per seat",
    body: "Add account managers, freelancers and clients without buying a seat for each.",
    rival: "$199–$399 per seat per month, every seat at full price.",
  },
  {
    label: "Approvals",
    figure: "Sign-off on every plan",
    body: "Hold posts until a teammate or client approves, from the $19 plan, with reviewers at no extra cost.",
    rival:
      "Multi-step approvals start at Professional ($299/seat); external approvers at Advanced.",
  },
  {
    label: "Developer tools",
    figure: "API and MCP included",
    body: "A documented REST API, webhooks and a hosted MCP server for AI agents on every plan.",
    rival:
      "API access is reserved for the Advanced tier, and its MCP server only reads TikTok results, in ChatGPT.",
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
    title: "Invite the team",
    body: "Add teammates and client reviewers at no per-seat cost, then set your approval flow.",
    time: "~1 minute",
  },
];

const others = [
  ["Hootsuite", "/vs/hootsuite"],
  ["Buffer", "/vs/buffer"],
  ["Agorapulse", "/vs/agorapulse"],
  ["Sendible", "/vs/sendible"],
] as const;

const comparison: Comparison = {
  name: "Sprout",
  title: "Three seats on Sprout cost $597 a month.",
  rest: "Unlimited seats on Zilfu cost $19.",
  lead: "Sprout charges about $199 a seat on Standard and puts approvals on a $299-per-seat tier. Zilfu is flat from $19/month, with unlimited team members and approvals included.",
  from: "From $199 / seat / month",
  gist: {
    title: "Sprout is an enterprise suite.",
    rest: "Zilfu is the flat-rate scheduler.",
    body: "Plenty of teams buy Sprout for the publishing and pay enterprise prices for features they never open. Zilfu is flat from $19. Bring the whole team, route posts through approvals, report with analytics and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "Sprout takes enterprise breadth and network coverage. Zilfu takes price, team model, approvals and automation.",
  disclaimer:
    "Published per-seat list rates as of June 2026, billed annually: Essentials $79, Standard $199, Professional $299 and Advanced $399 per seat/month; 5 profiles on Essentials and Standard, unlimited on Professional and above. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.sprout.tier,
      total: bill.sprout.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Four common setups, priced on both at June 2026 rates.",
  reasons: {
    title: "A scheduler, not a suite.",
    lead: "If scheduling and approvals are the job, the math changes.",
    items: reasons,
  },
  switching: "Your published history keeps living on each platform.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
