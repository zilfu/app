import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a good Planoly alternative?",
    answer:
      "If you have outgrown a single Instagram account or want more than Instagram, yes. Planoly is Instagram-first and priced per social set, one account per network, so each extra account or brand is another paid set. Zilfu holds several accounts per network on a flat plan from $19/month with unlimited users. Planoly still leads on its visual grid planner and shoppable storefront.",
  },
  {
    question: "I run two Instagram accounts. What's the difference?",
    answer:
      "On Planoly, two Instagram accounts means two social sets, so you need Growth at $48/month instead of Starter at $29. On Zilfu, both live in one workspace at no extra charge; your plan only caps the total number of connected accounts, not how many sit on the same network.",
  },
  {
    question: "Does Zilfu have a visual Instagram grid planner like Planoly?",
    answer:
      "No. Planoly's visual feed and grid planner is its signature strength, and Zilfu doesn't replicate it. Zilfu focuses on scheduling, approvals, analytics and multi-account publishing across every network. If a polished Instagram aesthetic preview is central to your work, Planoly does that better.",
  },
  {
    question: "Does Zilfu charge per seat like Planoly?",
    answer:
      "No. Every Zilfu plan includes unlimited team members. Planoly includes one user on Starter, two on Growth and six on Pro. An extra seat costs $5/month on Growth and $3 on Pro, and Starter can't add any.",
  },
  {
    question: "Can clients approve posts on Zilfu?",
    answer:
      "Yes, on every plan, from a link and without an account. Planoly's help pages describe comments and a read-only link you can share with a client, but no step that holds a post until someone approves it.",
  },
  {
    question: "Which networks does each support?",
    answer:
      "Zilfu supports Instagram, TikTok, YouTube, LinkedIn, Threads, Pinterest, Facebook and X. Planoly is built around Instagram and also covers Amazon. It doesn't post to X for you: it sends a reminder and you finish the post yourself.",
  },
];

export function meta() {
  return compareMeta({
    title: "Planoly Alternative — Multiple Accounts Per Network, Flat From $19 | Zilfu",
    description:
      "A Planoly alternative for teams beyond one Instagram. Zilfu holds several accounts per network on one flat plan from $19/mo with unlimited users and approvals; Planoly is Instagram-first, priced per social set with paid seats.",
    path: "/vs/planoly",
    name: "Planoly alternative",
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
      ["Pricing model", "Flat tiers", "Per social set + per seat", "zilfu"],
      ["Second account, same network", "Included", "New paid social set", "zilfu"],
      ["Extra teammate", "Included", "$5 / month, on Growth", "zilfu"],
      ["One account per network, solo", "$19 / month", "$29 / month Starter", "zilfu"],
    ],
  },
  {
    title: "Approvals & team",
    rows: [
      ["Approval workflow", "Every plan", "None listed", "zilfu"],
      ["Client reviewers", "Approve from a link", "Read-only link", "zilfu"],
      ["Team members", "Unlimited", "1 to 6 included", "zilfu"],
    ],
  },
  {
    title: "Visual & commerce",
    rows: [
      ["Visual Instagram grid planner", "None", "Yes", "rival"],
      ["Shoppable storefront", "None", "Yes", "rival"],
      ["Instagram DM automation", "None", "Yes", "rival"],
      ["Link in bio", "Included", "Included", null],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest", "Yes", "Yes", null],
      ["X", "Yes", "Reminder only", "zilfu"],
      ["YouTube", "Yes", "Yes", null],
      ["Amazon", "No", "Yes", "rival"],
    ],
  },
  {
    title: "Automation & API",
    rows: [
      ["REST API", "Every plan", "None listed", "zilfu"],
      ["MCP server for AI agents", "Hosted, included", "Hosted, included", null],
    ],
  },
];

// Planoly's prices, billed monthly, as of December 2026.
//
// A set has one account per network. Infinity means that the plan doesn't sell the extra.
const planolyPlans = [
  { name: "Starter", price: 29, sets: 1, users: 1, extraSet: Infinity, extraUser: Infinity },
  { name: "Growth", price: 48, sets: 2, users: 2, extraSet: 10, extraUser: 5 },
  { name: "Pro", price: 79, sets: 6, users: 6, extraSet: 8, extraUser: 3 },
];

// Common setups. `sets` is the most accounts on one network.
const scenarios = [
  {
    who: "Two-account creator",
    setup: "1 person, 2 Instagram accounts and a TikTok",
    people: 1,
    accounts: 3,
    sets: 2,
  },
  {
    who: "Small brand team",
    setup: "2 people, 3 Instagram accounts and a Pinterest",
    people: 2,
    accounts: 4,
    sets: 3,
  },
  {
    who: "Small agency",
    setup: "3 people, 5 clients with an Instagram and a Facebook Page each",
    people: 3,
    accounts: 10,
    sets: 5,
  },
];

// Get the price of what the plan doesn't include.
function addOns(needed: number, included: number, each: number) {
  return needed > included ? (needed - included) * each : 0;
}

function price(scenario: (typeof scenarios)[number]) {
  const planoly = planolyPlans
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
    planoly: planoly,
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Multi-account",
    figure: "Same network, no new set",
    body: "Connect as many accounts per network as you like in one workspace, scheduled together, with no per-set surcharge.",
    rival: "each extra same-network account needs another paid social set.",
  },
  {
    label: "Every network",
    figure: "Not just Instagram",
    body: "Schedule Instagram, TikTok, YouTube, LinkedIn, Threads, Pinterest, Facebook and X together, on one flat plan.",
    rival: "Instagram-first, and X posts go out as reminders you finish yourself.",
  },
  {
    label: "Team & approvals",
    figure: "Unlimited users and reviewers",
    body: "Invite teammates and clients at no per-seat cost, with approvals on every plan.",
    rival: "1 user on Starter and 2 on Growth, and its pages list no approval step.",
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
  ["Later", "/vs/later"],
  ["Pallyy", "/vs/pallyy"],
  ["Buffer", "/vs/buffer"],
  ["Metricool", "/vs/metricool"],
] as const;

const comparison: Comparison = {
  name: "Planoly",
  title: "Planoly bills you for the second Instagram.",
  rest: "Zilfu holds ten accounts for $19.",
  lead: "Planoly is Instagram-first and priced per social set, one account per network, so a second Instagram is a new paid set and teammates are paid seats. Zilfu is flat from $19/month for 10 accounts in any mix, with unlimited users.",
  from: "From $29 / month",
  gist: {
    title: "Planoly perfects the Instagram feed.",
    rest: "Zilfu runs every account.",
    body: "Add a second account on the same network, or a teammate, and Planoly meters it. Zilfu is flat from $19. Bring the whole team, route posts through approvals, send clients branded reports and automate it with the API. The bill only moves when your account count does.",
  },
  table,
  verdict:
    "Planoly takes Instagram aesthetics and creator commerce. Zilfu takes multi-account scale, team pricing and approvals.",
  disclaimer:
    "Published rates as of December 2026, billed monthly: Starter $29, Growth $48 and Pro $79, or $24, $38 and $64 a month when billed yearly. On Growth, an extra social set is $10 and an extra user $5. A social set holds one account per network. Planoly also has a free plan with 10 posts a month in its mobile app. Verify on planoly.com.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.planoly.name,
      total: bill.planoly.total,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Three common setups, priced on both at December 2026 monthly rates, add-ons included.",
  reasons: {
    title: "When you grow past one feed.",
    lead: "The friction shows up when you add accounts, networks or teammates.",
    items: reasons,
  },
  switching: "Let Planoly publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
