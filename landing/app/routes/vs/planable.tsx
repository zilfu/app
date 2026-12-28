import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a cheaper Planable alternative?",
    answer:
      "For agencies and multi-client teams, yes. Zilfu is one flat plan from $19/month with unlimited workspaces, unlimited posts and analytics included, while Planable bills $33 to $49 per workspace per month, caps posts at 60 to 150 per workspace, and sells analytics as a $12 to $14 per-workspace add-on. A 10-client agency on Planable Pro with analytics runs about $610/month; Zilfu Business is $79/month flat for up to 100 accounts.",
  },
  {
    question: "Does Planable have a free plan?",
    answer:
      "No. Planable offers a trial of 50 posts total, not per month, with no X (Twitter) publishing during the trial. Zilfu plans start at $19/month for 10 connected accounts, with unlimited posts, team members and approvals.",
  },
  {
    question: "Does Planable limit how many posts I can schedule?",
    answer:
      "Yes. Planable Basic includes 60 posts per workspace per month and Pro includes 150, and even drafts count against the quota. Zilfu plans have unlimited posts, and drafts never count against anything.",
  },
  {
    question: "Are approvals included on Planable Basic?",
    answer:
      "Only partially. Planable Basic offers None and Optional approval types; there's no required-approval mode until Pro, and multi-level approvals are reserved for Enterprise. Zilfu includes approvals on every plan from $19: posts hold in a pending state until a teammate or client approves or requests changes, with unlimited client reviewers.",
  },
  {
    question: "Does Planable have an API?",
    answer:
      "Yes, on Pro and Enterprise, but not on Basic. It has no webhooks yet, so your code has to keep checking for changes. Planable's MCP server works on every plan. Zilfu includes a full REST API with tokens, signed webhooks and a hosted MCP server on every plan.",
  },
  {
    question: "What does Planable do that Zilfu does not?",
    answer:
      "Planable's review workflow goes deeper: multi-level approval chains, a kanban approvals view, and comments and annotations directly on post previews. It also reviews non-social content (briefs, blog posts, emails, newsletters) in the same pipeline, publishes to Google Business Profile, and sells a social inbox as a paid add-on. Zilfu keeps sign-off simple, approve or request changes, and focuses on scheduling, approvals and analytics at a flat price.",
  },
];

export function meta() {
  return compareMeta({
    title: "Planable Alternative — Approvals Without the Per-Workspace Meter | Zilfu",
    description:
      "A Planable alternative without per-workspace billing or post caps. Zilfu is flat from $19/mo with unlimited posts, analytics and approvals; Planable charges $33–49 per workspace, caps posts at 60–150 and sells analytics as an add-on.",
    path: "/vs/planable",
    name: "Planable alternative",
    published: "2026-07-05",
    modified: "2026-12-28",
    faq,
  });
}

// Each row ends with the winner, or null for a tie.
const table: Comparison["table"] = [
  {
    title: "Pricing & limits",
    rows: [
      ["Pricing model", "Flat tiers", "Per workspace + add-ons", "zilfu"],
      ["Entry price", "$19 / month, unlimited workspaces", "$33 / workspace / month", "zilfu"],
      ["Monthly post caps", "Unlimited", "60 or 150 per workspace, drafts count", "zilfu"],
      ["Analytics", "Every plan", "$12–14 / workspace add-on", "zilfu"],
      ["Accounts per workspace", "Up to plan cap, any mix", "4 or 10 pages", "zilfu"],
    ],
  },
  {
    title: "Approvals",
    rows: [
      ["Required approvals", "Every plan", "Pro+, Basic is optional only", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Unlimited, free", null],
      ["Multi-level approval chains", "None", "Enterprise", "rival"],
    ],
  },
  {
    title: "Review depth & content",
    rows: [
      ["Feedback on posts", "Internal and client comments", "Annotations on previews", "rival"],
      ["Kanban approvals view", "None", "Yes", "rival"],
      ["Briefs, blogs and emails", "None", "Yes", "rival"],
      ["Social inbox", "Comments, 3 networks, included", "Paid add-on", null],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Google Business", "Not yet", "Yes", "rival"],
      ["Link in bio", "Included", "None", "zilfu"],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "Pro & Enterprise", "zilfu"],
      ["Webhooks", "Signed, every plan", "None", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "Hosted, every plan", null],
    ],
  },
];

// Planable's prices per workspace, as of June 2026.
//
// Basic has 4 pages and optional approvals, and Pro has 10 and required ones. Analytics
// costs $12 on Pro, and has no public price on Basic.
const BASIC = 33;

const PRO = 49;

const PRO_ANALYTICS = 12;

// Common setups, with a Planable workspace for each brand or client.
const scenarios = [
  {
    who: "Freelancer",
    setup: "1 brand, 4 accounts, optional sign-off",
    workspaces: 1,
    accounts: 4,
    pro: false,
  },
  {
    who: "In-house team",
    setup: "1 brand, 8 accounts, required approvals and analytics",
    workspaces: 1,
    accounts: 8,
    pro: true,
  },
  {
    who: "Small agency",
    setup: "3 clients, 9 accounts, approvals and analytics",
    workspaces: 3,
    accounts: 9,
    pro: true,
  },
  {
    who: "Agency",
    setup: "10 clients, 40 accounts, approvals and analytics",
    workspaces: 10,
    accounts: 40,
    pro: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const tier = scenario.pro
    ? { name: "Pro + Analytics", workspace: PRO + PRO_ANALYTICS }
    : { name: "Basic", workspace: BASIC };

  const total = scenario.workspaces * tier.workspace;

  const plan = planFor(scenario.accounts);

  return {
    planable: { tier: tier.name, total },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Pricing",
    figure: "Flat, not per workspace",
    body: "Add clients without adding bills. Zilfu Business is $79/mo for up to 100 accounts across unlimited workspaces.",
    rival: "$33–49 per workspace plus $12–14 for analytics: about $610/mo for 10 clients.",
  },
  {
    label: "Posts",
    figure: "No post meter",
    body: "Schedule as much as the calendar holds. Every plan has unlimited posts, and drafts never count.",
    rival: "60 posts (Basic) or 150 (Pro) per workspace per month, drafts included.",
  },
  {
    label: "Approvals",
    figure: "Sign-off on every plan",
    body: "Hold posts until a teammate or client approves, from $19, with reviewers at no extra cost.",
    rival: "no required-approval mode on Basic; multi-level approvals are Enterprise-only.",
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
  ["Loomly", "/vs/loomly"],
  ["Sendible", "/vs/sendible"],
  ["Hootsuite", "/vs/hootsuite"],
  ["Buffer", "/vs/buffer"],
] as const;

const comparison: Comparison = {
  name: "Planable",
  title: "Ten clients cost $610 a month on Planable.",
  rest: "On Zilfu, $79.",
  lead: "Planable charges $33–49 per workspace, caps posts at 60–150 a month and sells analytics as an add-on, per workspace. Zilfu is flat from $19/month, with unlimited posts, workspaces, analytics and approvals.",
  from: "From $33 / workspace / month",
  gist: {
    title: "Planable meters approvals per workspace.",
    rest: "Zilfu includes them, flat.",
    body: "Every client is another workspace bill, every post counts against a cap, and analytics costs extra on each one. Zilfu is flat from $19. Bring the whole team, route posts through approvals, report with analytics and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "Planable takes review depth and non-social content. Zilfu takes price, post limits, analytics and the API.",
  disclaimer:
    "Published per-workspace rates as of June 2026: Basic $33 and Pro $49 per workspace/month, with 60 or 150 posts and 4 or 10 social pages per workspace; analytics ($12–14) and the social inbox ($7.50–9) are per-workspace add-ons. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.planable.tier,
      total: bill.planable.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 3,
  billNote: "Four common setups, priced on both at June 2026 rates.",
  reasons: {
    title: "Approvals shouldn't come with a meter.",
    lead: "Planable's review workflow is genuinely deep. Its per-workspace meter is the cost.",
    items: reasons,
  },
  switching: "Let Planable publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
