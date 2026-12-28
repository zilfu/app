import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "How much does Buffer cost per channel in 2026?",
    answer:
      "Buffer bills per connected channel. As of October 2026, Essentials is $5 per channel per month and Team is $10 per channel per month at Buffer's annual rates, so ten channels on Team come to $100 a month. Channels above ten cost less, $4 a month from the 11th if you pay monthly. Zilfu is flat: $19/month for 10 accounts, $39 for 30, $79 for 100, $179 for 300.",
  },
  {
    question: "Does Buffer charge for extra team members?",
    answer:
      "Not per seat, but Free and Essentials are single-user. Inviting anyone means moving every channel to the Team plan, which doubles the per-channel rate. Zilfu includes unlimited team members on every plan.",
  },
  {
    question: "Which Buffer plan has approval workflows?",
    answer:
      "Only Team. Free and Essentials have no approvals because they have no second user to approve. On Zilfu, approvals are included on every plan, along with approve-only client reviewers who never need a paid seat.",
  },
  {
    question: "Is Buffer's free plan enough?",
    answer:
      "For up to three channels and one person, often yes. It caps each channel at 10 queued posts and keeps 30 days of analytics history. Zilfu has no free plan; it starts at $19/month, so if Buffer Free covers you, it's the cheaper choice.",
  },
  {
    question: "Does Buffer have an API and an MCP server?",
    answer:
      "Yes. Buffer launched a GraphQL API in May 2026, available on every plan with monthly request quotas, and an MCP server in June 2026. Its legacy REST API is closed to new apps and retires on 1 February 2027. Zilfu also includes a REST API and a hosted MCP server on every plan.",
  },
  {
    question: "Does Buffer support webhooks?",
    answer:
      "No. Buffer's developer docs don't offer webhooks, so tools have to poll for changes. Zilfu sends webhooks when posts publish, fail or get scheduled, on every plan.",
  },
  {
    question: "Will I lose my scheduled posts when I leave Buffer?",
    answer:
      "Anything Buffer hasn't published yet stays inside Buffer until you cancel. You can let those posts go out and switch fresh, or rebuild the queue in Zilfu in a few minutes. Already-published posts keep living on each social platform either way.",
  },
  {
    question: "Does Zilfu support every network Buffer does?",
    answer:
      "Not yet, honestly. Zilfu covers Instagram, TikTok, YouTube, LinkedIn, Threads, Pinterest, Facebook, and X. Buffer additionally supports Bluesky, Mastodon, Google Business Profile, and Substack. If those are core to your workflow, Buffer is the better fit.",
  },
];

export function meta() {
  return compareMeta({
    title: "Buffer Alternative — No Per-Channel Pricing, Flat Plans from $19/mo | Zilfu",
    description:
      "Compare Buffer alternatives. Buffer bills every channel and puts teammates and approvals on its Team plan. Zilfu is flat from $19 for 10 accounts, with teammates, approvals and webhooks included.",
    path: "/vs/buffer",
    name: "Buffer alternative",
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
      ["Pricing model", "Flat tiers", "Per channel, per tier", "zilfu"],
      ["10 channels", "$19 / month", "$50 to $100 / month", "zilfu"],
      ["Free plan", "None", "3 channels, 1 user", "rival"],
      ["Extra teammates", "Never charged", "Team plan, double the rate", "zilfu"],
      ["Free trial", "7 days, no card", "14-day trial", null],
    ],
  },
  {
    title: "Team & approvals",
    rows: [
      ["Team members", "Unlimited, every plan", "Team plan only", "zilfu"],
      ["Approval workflow", "Every plan", "Team plan only", "zilfu"],
      ["Client reviewers", "Unlimited, free", "Team plan only", "zilfu"],
      ["Branded client reports", "Every plan", "Team plan only", "zilfu"],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Bluesky, Mastodon, Google Business, Substack", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Engagement & analytics",
    rows: [
      ["Comment inbox", "Threads, Instagram, Facebook", "Every plan", null],
      ["AI reply suggestions", "None", "Yes", "rival"],
      ["Per-account analytics", "Every plan", "Every plan", null],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["API", "REST, every plan", "GraphQL, every plan", null],
      ["MCP server for AI agents", "Hosted, included", "Hosted, included", null],
      ["Webhooks", "Every plan", "None", "zilfu"],
    ],
  },
];

// Buffer's prices per channel, billed annually, as of October 2026. Monthly billing costs
// more.
const ESSENTIALS = 5;

const TEAM = 10;

// Common setups. A second user or approvals need Team. Channels above ten cost less, so
// every setup stays within ten.
const scenarios = [
  { who: "Solo creator", setup: "1 person, 6 channels", people: 1, channels: 6, approvals: false },
  {
    who: "Busy creator",
    setup: "1 person, 10 channels",
    people: 1,
    channels: 10,
    approvals: false,
  },
  { who: "Small team", setup: "3 people, 7 channels", people: 3, channels: 7, approvals: false },
  {
    who: "Agency",
    setup: "4 teammates and a client reviewer, 10 channels, approvals",
    people: 5,
    channels: 10,
    approvals: true,
  },
];

function price(scenario: (typeof scenarios)[number]) {
  const team = scenario.approvals || scenario.people > 1;
  const total = scenario.channels * (team ? TEAM : ESSENTIALS);

  const plan = planFor(scenario.channels);

  return {
    buffer: { tier: team ? "Team" : "Essentials", total },
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Pricing",
    figure: "Billed per channel",
    body: "Ten channels on the Team plan come to $100 a month. Every new client account raises the bill.",
    source: "buffer.com/pricing, October 2026",
  },
  {
    label: "Free plan",
    figure: "10 posts per channel",
    body: "The free queue holds ten posts per channel. Anything beyond that waits until one publishes.",
    source: "buffer.com/pricing, October 2026",
  },
  {
    label: "Legacy API",
    figure: "Retires February 2027",
    body: "Integrations on Buffer's old REST API must be rebuilt on its new GraphQL API before then.",
    source: "developers.buffer.com, 2026",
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
    title: "Cancel Buffer",
    body: "Downgrade from Buffer's billing page once your first week is scheduled.",
    time: "~1 minute",
  },
];

const others = [
  ["Hootsuite", "/vs/hootsuite"],
  ["Sprout Social", "/vs/sprout-social"],
  ["Later", "/vs/later"],
  ["Agorapulse", "/vs/agorapulse"],
] as const;

const comparison: Comparison = {
  name: "Buffer",
  title: "Keep your 10 accounts.",
  rest: "Cut your Buffer bill by $81 a month.",
  lead: "Buffer bills every channel you connect, and doubles the rate once you add a teammate. Zilfu is flat from $19/month for 10 accounts, with teammates, approvals and webhooks included.",
  from: "From $5 / channel / month",
  gist: {
    title: "Buffer meters channels.",
    rest: "Zilfu sells plans.",
    body: "On Buffer every new client account is another $5 to $10 a month, and the first teammate moves every channel to the pricier plan. Zilfu is flat from $19. Bring the whole team, route posts through approvals, send clients branded reports and drive it all from the API and webhooks. Ten accounts or one, the bill stays the same.",
  },
  table,
  verdict: "Buffer takes channels and the free tier. Zilfu takes pricing, teams and webhooks.",
  disclaimer:
    "Published rates as of October 2026. Buffer Essentials is $5 and Team $10 per channel/month, billed annually; channels above ten cost less. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.buffer.tier,
      total: bill.buffer.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 3,
  billNote: "Four common setups, priced on both at October 2026 rates.",
  reasons: { title: "Why teams leave. On the record.", items: reasons },
  switching: "Let Buffer publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
