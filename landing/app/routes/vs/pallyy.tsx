import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a cheaper Pallyy alternative?",
    answer:
      "It depends on your accounts. Pallyy is priced per social set, one account per network, so a second Instagram account or another client is a new set at $10/month. Its $25 Pro plan is for one person, so a team needs Agency at $99/month. Zilfu is flat from $19/month with several accounts per network and unlimited team members included, so the gap grows as you add accounts and people. For one account per network, Pallyy also has a free plan with 15 scheduled image posts a month.",
  },
  {
    question: "I run two Instagram accounts. What's the difference?",
    answer:
      "On Pallyy, two Instagram accounts means two social sets, which is $10/month extra. On Zilfu, both live in one workspace at no extra charge; your plan only caps the total number of connected accounts, not how many sit on the same network.",
  },
  {
    question: "Does Zilfu charge per teammate like Pallyy?",
    answer:
      "No. Every Zilfu plan includes unlimited team members. Pallyy's Pro plan is for one person and can't add more. Agency costs $99/month with three users, and each extra user is $10/month.",
  },
  {
    question: "Does Pallyy do anything Zilfu does not?",
    answer:
      "Yes. Pallyy answers DMs as well as comments, and it has a visual Instagram grid planner for arranging your feed. Zilfu has neither, though its comment inbox for Threads, Instagram and Facebook covers replying to comments on every plan. Both include a link-in-bio page. If DMs or feed planning are core to your workflow, Pallyy adds them.",
  },
  {
    question: "Can clients approve posts on Zilfu?",
    answer:
      "Yes, on every plan: send a post for sign-off and it holds in a pending state until a reviewer approves it or requests changes. Clients can do it from a link, without an account. Reviewers add no charge. Pallyy also supports client review through a shared calendar link.",
  },
  {
    question: "Which networks does each support?",
    answer:
      "Zilfu supports Instagram, TikTok, YouTube, LinkedIn, Threads, Pinterest, Facebook and X. Pallyy also covers Google Business Profile and Bluesky.",
  },
];

export function meta() {
  return compareMeta({
    title: "Pallyy Alternative — Multiple Accounts Per Network, No Per-Set Fees | Zilfu",
    description:
      "A Pallyy alternative without per-social-set metering. Zilfu holds several accounts per network on one flat plan from $19/mo, with unlimited team members, where Pallyy charges $10 for each extra set and starts teams at $99.",
    path: "/vs/pallyy",
    name: "Pallyy alternative",
    published: "2026-06-25",
    modified: "2026-12-28",
    faq,
  });
}

// Each row ends with the winner, or null for a tie.
const table: Comparison["table"] = [
  {
    title: "Pricing & accounts",
    rows: [
      ["Pricing model", "Flat tiers", "Per social set + per user", "zilfu"],
      ["Second account, same network", "Included", "New set, $10 / month", "zilfu"],
      ["First teammate", "Included", "Needs Agency, $99 / month", "zilfu"],
      ["One account per network, solo", "$19 / month", "$25 / month Pro", "zilfu"],
    ],
  },
  {
    title: "Approvals & team",
    rows: [
      ["Client review", "Link, no account needed", "Shared calendar link", null],
      ["Team members", "Unlimited", "1 on Pro, 3 on Agency", "zilfu"],
    ],
  },
  {
    title: "Engagement & planning",
    rows: [
      ["Social inbox", "Comments, 3 networks", "Comments and DMs", "rival"],
      ["Visual Instagram grid planner", "None", "Yes", "rival"],
      ["Link in bio", "Included", "Included", null],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Google Business, Bluesky", "Not yet", "Yes", "rival"],
    ],
  },
  {
    title: "Automation & openness",
    rows: [
      ["REST API", "Every plan", "Included", null],
      ["MCP server for AI agents", "Hosted, included", "Hosted, included", null],
      ["Open source, self-hosting", "Yes", "No", "zilfu"],
    ],
  },
];

// Pallyy's prices, billed monthly, as of December 2026.
//
// A set has one account per network. Infinity means that an extra has no public price.
const pallyyPlans = [
  { name: "Pro", price: 25, sets: 1, users: 1, extraSet: 10, extraUser: Infinity },
  { name: "Agency", price: 99, sets: 10, users: 3, extraSet: 10, extraUser: 10 },
  { name: "Scale", price: 199, sets: 30, users: 10, extraSet: Infinity, extraUser: Infinity },
];

// Common setups. `sets` is the most accounts on one network.
const scenarios = [
  {
    who: "Two-account creator",
    setup: "1 person, 2 Instagram accounts",
    people: 1,
    accounts: 2,
    sets: 2,
  },
  {
    who: "Brand team",
    setup: "3 people, 3 Instagram accounts and a TikTok",
    people: 3,
    accounts: 4,
    sets: 3,
  },
  {
    who: "Small agency",
    setup: "3 people, 8 clients with an Instagram and a Facebook Page each",
    people: 3,
    accounts: 16,
    sets: 8,
  },
];

// Get the price of what the plan doesn't include.
function addOns(needed: number, included: number, each: number) {
  return needed > included ? (needed - included) * each : 0;
}

function price(scenario: (typeof scenarios)[number]) {
  const pallyy = pallyyPlans
    .map((candidate) => {
      return {
        name: candidate.name,
        total:
          candidate.price +
          addOns(scenario.sets, candidate.sets, candidate.extraSet) +
          addOns(scenario.people, candidate.users, candidate.extraUser),
      };
    })
    .reduce((cheapest, candidate) => {
      return candidate.total < cheapest.total ? candidate : cheapest;
    });

  const plan = planFor(scenario.accounts);

  return {
    pallyy: pallyy,
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Multi-account",
    figure: "Same network, no new set",
    body: "Connect as many Instagram, Facebook or TikTok accounts as you like in one workspace, with no per-set surcharge.",
    rival: "each extra same-network account needs another social set at $10/month.",
  },
  {
    label: "Team",
    figure: "Unlimited teammates, free",
    body: "Add colleagues, freelancers and client reviewers without a per-user line item.",
    rival: "Pro is for one person, and Agency starts at $99/month with three.",
  },
  {
    label: "Open source",
    figure: "Run it yourself if you like",
    body: "Zilfu's code is public, so you can host it on your own server. The hosted plans include the REST API and an MCP server for AI agents.",
    rival: "an API and an MCP server too, but only as a hosted service.",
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
  ["Planoly", "/vs/planoly"],
  ["Later", "/vs/later"],
  ["Buffer", "/vs/buffer"],
  ["Metricool", "/vs/metricool"],
] as const;

const comparison: Comparison = {
  name: "Pallyy",
  title: "Three people cost $99 a month on Pallyy.",
  rest: "On Zilfu, $19.",
  lead: "Pallyy prices per social set, one account per network, so a second Instagram is a second set at $10/mo, and a team needs its $99 Agency plan. Zilfu is flat from $19/month for 10 accounts in any mix, with unlimited team members.",
  from: "From $25 / month",
  gist: {
    title: "Pallyy meters by the account.",
    rest: "Zilfu charges one flat price.",
    body: "Run several accounts per network or grow the team, and the per-set math adds up. Zilfu is flat from $19. Bring the whole team, route posts through approvals, send clients branded reports and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "Pallyy takes DMs, its grid planner and network breadth. Zilfu takes multi-account pricing, unlimited team members and open source.",
  disclaimer:
    "Published rates as of December 2026, billed monthly: Free, Pro $25, Agency $99 and Scale $199. An extra social set is $10 on Pro and Agency, and an extra user is $10 on Agency. A social set holds one account per network. Accurate to the best of our knowledge; verify on each provider's pricing page.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.pallyy.name,
      total: bill.pallyy.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Three common setups, priced on both at December 2026 monthly rates, add-ons included.",
  reasons: {
    title: "When the per-set math stops adding up.",
    lead: "The friction shows up when you manage several accounts per network, or grow the team.",
    items: reasons,
  },
  switching: "Let Pallyy publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
