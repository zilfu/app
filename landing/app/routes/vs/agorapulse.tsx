import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a cheaper Agorapulse alternative?",
    answer:
      "For scheduling, approvals and multi-account publishing, yes. Zilfu is one flat plan from $19/month with unlimited team members, while Agorapulse bills per user (about $79 to $149 per seat per month) and caps every paid plan at 10 social profiles. Agorapulse is a broader suite (DMs and reviews in a unified inbox, social listening, ROI reporting), so it does more, at a higher, seat-metered price.",
  },
  {
    question: "Does Zilfu charge per seat like Agorapulse?",
    answer:
      "No. Every Zilfu plan includes unlimited team members. Agorapulse bills per user, so each teammate who needs access adds the full per-seat tier price.",
  },
  {
    question: "Are approvals included, or gated like on Agorapulse?",
    answer:
      "Included on every Zilfu plan, starting with the $19 Pro plan, with reviewers at no extra cost. Agorapulse has no approval workflow on its entry Standard tier; approvals start at Professional, and multi-step approvals are reserved for its Custom plan.",
  },
  {
    question: "Is there a limit on accounts per network?",
    answer:
      "A Zilfu workspace holds as many accounts per network as you connect, up to your plan's total account cap (10 on Pro, 30 on Growth, 100 on Business, 300 on Scale). Agorapulse caps every paid plan at 10 social profiles regardless of team size, and additional profiles are paid add-ons.",
  },
  {
    question: "What does Agorapulse do that Zilfu does not?",
    answer:
      "Agorapulse answers DMs and reviews in a unified inbox, adds social listening and ROI and attribution reporting, and publishes to Google Business Profile, Bluesky and Reddit. Zilfu doesn't do those. It has its own comment inbox for Threads, Instagram and Facebook on every plan, and focuses on scheduling, approvals, analytics and multi-account publishing at a flat price.",
  },
  {
    question: "Does Agorapulse still have a free plan?",
    answer:
      "Agorapulse has announced it is discontinuing its free plan in 2026, leaving a 30-day trial. Zilfu plans start at $19/month for 10 connected accounts, with unlimited posts, team members and approvals.",
  },
];

export function meta() {
  return compareMeta({
    title: "Agorapulse Alternative — Flat Pricing, Unlimited Users, Approvals Included | Zilfu",
    description:
      "An Agorapulse alternative without per-seat pricing or a 10-profile cap. Zilfu is flat from $19/mo with unlimited team members and approvals; Agorapulse bills from about $79 a seat and gates approvals behind Professional.",
    path: "/vs/agorapulse",
    name: "Agorapulse alternative",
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
      ["Entry price", "$19 / month", "~$79 / seat / month", "zilfu"],
      ["Team members", "Unlimited", "Paid per seat", "zilfu"],
      ["Profile cap", "10, 30, 100 or 300 by plan", "10, then paid add-ons", "zilfu"],
    ],
  },
  {
    title: "Approvals",
    rows: [
      ["Approval workflow", "Every plan", "Professional+ at ~$119 / seat", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Paid seat each", "zilfu"],
      ["Multi-step approvals", "None", "Custom plan", "rival"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Google Business, Bluesky, Reddit", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Engagement & reporting",
    rows: [
      ["Social inbox", "Comments, 3 networks", "Comments, DMs, reviews", "rival"],
      ["Social listening", "None", "Yes", "rival"],
      ["ROI and attribution reporting", "None", "Yes", "rival"],
      ["Per-account analytics", "Yes", "Yes", null],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "Higher tiers", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "Drafts only, in beta", "zilfu"],
    ],
  },
];

// Agorapulse's prices per user, billed annually, as of June 2026.
//
// Plans include 10 profiles, and more have no public price, so every setup stays within
// 10.
const STANDARD = 79;

const PROFESSIONAL = 119;

// Common setups. Approvals need Professional.
const scenarios = [
  { who: "Solo marketer", setup: "1 person, 8 accounts", people: 1, accounts: 8, approvals: false },
  { who: "Small team", setup: "3 people, 10 accounts", people: 3, accounts: 10, approvals: false },
  {
    who: "Team with sign-off",
    setup: "3 people, 10 accounts, approvals",
    people: 3,
    accounts: 10,
    approvals: true,
  },
  {
    who: "Agency",
    setup: "5 teammates and a client reviewer, 10 accounts, approvals",
    people: 6,
    accounts: 10,
    approvals: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const tier = scenario.approvals
    ? { name: "Professional", seat: PROFESSIONAL }
    : { name: "Standard", seat: STANDARD };

  const plan = planFor(scenario.accounts);

  return {
    agorapulse: { tier: tier.name, total: scenario.people * tier.seat },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Pricing",
    figure: "Flat, not per seat",
    body: "Add account managers, freelancers and clients without buying a seat for each.",
    rival: "roughly $79–$149 per seat per month, every user billed.",
  },
  {
    label: "Accounts",
    figure: "No 10-profile wall",
    body: "Connect several accounts per network up to your plan cap: 10 on Pro, 30 on Growth, 100 on Business, 300 on Scale.",
    rival: "every paid plan caps at 10 profiles; more cost extra.",
  },
  {
    label: "Approvals",
    figure: "Sign-off on every plan",
    body: "Hold posts until a teammate or client approves, from the $19 plan, with reviewers at no extra cost.",
    rival: "no approval workflow on Standard; it starts at Professional.",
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
  ["Vista Social", "/vs/vista-social"],
  ["Sendible", "/vs/sendible"],
  ["Buffer", "/vs/buffer"],
] as const;

const comparison: Comparison = {
  name: "Agorapulse",
  title: "Three people pay Agorapulse $237 a month.",
  rest: "Zilfu is $19 for all of them.",
  lead: "Agorapulse bills roughly $79 to $149 a seat, caps every plan at 10 profiles and gates approvals behind Professional. Zilfu is flat from $19/month, with unlimited team members and approvals included.",
  from: "From ~$79 / seat / month",
  gist: {
    title: "Agorapulse is an inbox-led suite.",
    rest: "Zilfu is the flat-rate scheduler.",
    body: "If you mainly schedule, approve and publish, a per-seat bill and a 10-profile wall add up fast. Zilfu is flat from $19. Bring the whole team, route posts through approvals, report with analytics and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "Agorapulse takes inbox, listening and ROI reporting. Zilfu takes price, team model, profile limits and approvals.",
  disclaimer:
    "Published per-seat rates as of June 2026, billed annually: Standard ~$79, Professional ~$119 and Advanced ~$149 per seat/month. Every paid plan includes 10 social profiles, with extra profiles as paid add-ons. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.agorapulse.tier,
      total: bill.agorapulse.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Four common setups, priced on both at June 2026 rates.",
  reasons: {
    title: "A scheduler, not a whole suite.",
    lead: "If scheduling, approvals and multi-account publishing are the job, the math changes.",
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
