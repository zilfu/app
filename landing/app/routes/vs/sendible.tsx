import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a cheaper Sendible alternative?",
    answer:
      "For client approvals and multi-account scheduling, yes. Zilfu includes approvals on every plan from $19/month, while Sendible's approval workflow starts on its $89 Traction tier (as of 2026). Sendible is a fuller agency suite (white-label dashboards, DMs in a unified inbox, social listening), so it does more, but it costs more to get there.",
  },
  {
    question: "Does Zilfu offer white-label client reports like Sendible?",
    answer:
      "Yes, and on every plan. A Zilfu report link carries your agency's name, logo, accent color and footer, with Zilfu's own branding switched off; the client opens it without an account or a seat and can save it as a PDF. Sendible still leads on two things: its Client Connect dashboard is a branded place clients log into, and its reports can be scheduled to send themselves. Zilfu brands the report you send, not the app your team works in.",
  },
  {
    question: "How do approvals compare?",
    answer:
      "Zilfu includes a full approval workflow on every plan, even the $19 Pro plan, with reviewers at no extra cost. Sendible's approval workflow starts at its Traction tier ($89/month), with clients reviewing through branded Client Connect dashboards.",
  },
  {
    question: "Does Zilfu charge per seat or bundle users like Sendible?",
    answer:
      "Neither: every Zilfu plan includes unlimited team members. Sendible bundles a fixed number of users into each tier (roughly 1, 4, 7, 20, then 80), so adding people can mean moving up a tier.",
  },
  {
    question: "Can I manage multiple accounts on the same network?",
    answer:
      "Yes, on any Zilfu plan: a workspace holds as many accounts per network as you connect, scheduled together. On Sendible, each connected account counts as one profile against your plan's profile cap.",
  },
  {
    question: "Which networks does Zilfu support versus Sendible?",
    answer:
      "Zilfu supports Instagram, TikTok, YouTube, LinkedIn, Threads, Pinterest, Facebook and X. Sendible also covers Bluesky, Google Business Profile and WordPress, so it reaches more destinations today.",
  },
];

export function meta() {
  return compareMeta({
    title: "Sendible Alternative — Agency Approvals & Multi-Account, Flat From $19 | Zilfu",
    description:
      "A Sendible alternative for agencies that want client approvals and multi-account scheduling at a flat price. Zilfu includes approvals and unlimited team members from $19/mo; Sendible gates approvals behind its $89 tier.",
    path: "/vs/sendible",
    name: "Sendible alternative",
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
      ["Pricing model", "Flat tiers", "Bundled user + profile tiers", "zilfu"],
      ["Entry price", "$19 / month, 10 accounts", "$29 / month, 6 profiles", "zilfu"],
      ["Team members", "Unlimited", "Fixed per tier, 1 to 80", "zilfu"],
      ["Accounts per network", "Any mix, one pool", "Each counts toward the cap", "zilfu"],
    ],
  },
  {
    title: "Approvals & reporting",
    rows: [
      ["Approval workflow", "Every plan", "Traction+ at $89 / month", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Client Connect dashboards", null],
      ["Branded client reports", "Every plan", "Paid add-on, higher tiers", "zilfu"],
      ["White-label client dashboard", "None", "Yes", "rival"],
      ["Scheduled report emails", "None", "Yes", "rival"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Bluesky, Google Business, WordPress", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Engagement",
    rows: [
      ["Social inbox", "Comments, 3 networks", "Unified, with DMs", "rival"],
      ["Social listening", "None", "Yes", "rival"],
      ["Per-account analytics", "Yes", "Yes", null],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "Announced, not live yet", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "None", "zilfu"],
    ],
  },
];

// Sendible's monthly prices, as of June 2026. Each plan has a fixed number of users, and
// approvals need Traction.
const sendiblePlans = [
  { name: "Creator", price: 29, users: 1, profiles: 6, approvals: false },
  { name: "Traction", price: 89, users: 4, profiles: Infinity, approvals: true },
  { name: "Scale", price: 199, users: 7, profiles: Infinity, approvals: true },
  { name: "Advanced", price: 299, users: 20, profiles: Infinity, approvals: true },
];

// Common setups, on the cheapest plan that fits.
const scenarios = [
  { who: "Solo creator", setup: "1 person, 6 accounts", people: 1, accounts: 6, approvals: false },
  {
    who: "Freelancer with client sign-off",
    setup: "1 person, 8 accounts, approvals",
    people: 1,
    accounts: 8,
    approvals: true,
  },
  {
    who: "Small agency",
    setup: "6 people, 30 accounts, approvals",
    people: 6,
    accounts: 30,
    approvals: true,
  },
  {
    who: "Growing agency",
    setup: "12 people, 80 accounts, approvals",
    people: 12,
    accounts: 80,
    approvals: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const sendible =
    sendiblePlans.find((candidate) => {
      return (
        candidate.users >= scenario.people &&
        candidate.profiles >= scenario.accounts &&
        (!scenario.approvals || candidate.approvals)
      );
    }) ?? sendiblePlans[sendiblePlans.length - 1];

  const plan = planFor(scenario.accounts);

  return {
    sendible: { tier: sendible.name, total: sendible.price },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Approvals",
    figure: "Sign-off from $19",
    body: "Hold posts until a teammate or client approves, with reviewers at no extra cost, on every plan.",
    rival: "Approval workflows start at the $89 Traction tier.",
  },
  {
    label: "Team",
    figure: "Unlimited, not bundled",
    body: "Add account managers, freelancers and clients without moving up a tier to get more users.",
    rival: "Users are bundled per tier: 1, 4, 7, 20, then 80.",
  },
  {
    label: "Developer tools",
    figure: "API and MCP included",
    body: "A documented REST API and a hosted MCP server, so your stack and your AI agents can publish directly.",
    rival: "No MCP server, and its publishing API isn't out yet.",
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
  ["Agorapulse", "/vs/agorapulse"],
  ["SocialPilot", "/vs/socialpilot"],
  ["Hootsuite", "/vs/hootsuite"],
  ["Vista Social", "/vs/vista-social"],
  ["Planable", "/vs/planable"],
] as const;

const comparison: Comparison = {
  name: "Sendible",
  title: "Approvals cost $89 a month on Sendible.",
  rest: "Here they come with the $19 plan.",
  lead: "Sendible reserves approvals for its $89 tier and bundles a fixed number of users into each plan. Zilfu is flat from $19/month, with approvals and unlimited team members included.",
  from: "From $29 / month",
  gist: {
    title: "Sendible is the agency suite.",
    rest: "Zilfu is the flat-price workhorse.",
    body: "Approvals, client visibility and multi-account scheduling are table stakes for agency work. On Zilfu they start at $19. Bring the whole team, route posts through approvals, send clients branded reports and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "Sendible takes white-label dashboards, DMs and network reach. Zilfu takes price, team model, approvals and automation.",
  disclaimer:
    "Published monthly rates as of June 2026: Creator $29, Traction $89, Scale $199, Advanced $299 and Enterprise $750, with users and social profiles bundled per tier. White-label is a paid add-on on higher tiers. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.sendible.tier,
      total: bill.sendible.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Four common setups, priced on both at June 2026 monthly rates.",
  reasons: {
    title: "Agency basics, without the agency tier.",
    lead: "Approvals and multi-account scheduling shouldn't need your tool's pricier plans.",
    items: reasons,
  },
  switching: "Let Sendible publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
