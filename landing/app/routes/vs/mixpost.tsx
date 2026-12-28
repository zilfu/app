import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a good Mixpost alternative?",
    answer:
      "Yes, for teams. Zilfu includes approvals, unlimited people and an inbox for comments on every plan, from $19 a month. On Mixpost Cloud, teams and approvals start at $79 a month. Mixpost is the better choice if you need Bluesky, Mastodon or Google Business.",
  },
  {
    question: "How much does Mixpost cost?",
    answer:
      "As of December 2026, Mixpost Cloud costs $29 a month for 11 channels, $49 for 24, $79 for 48 and $149 for 180. On your own server, Mixpost Lite is free, Pro costs $299 once and Enterprise costs $1,199 once. Pro includes one year of updates, and each further year costs $299.",
  },
  {
    question: "Is Mixpost free and open source?",
    answer:
      "Mixpost Lite is. It's free under the AGPL-3.0 license, and posts to Facebook Pages, X, Mastodon, Bluesky and Pixelfed. Instagram, LinkedIn, TikTok, Pinterest, Threads, YouTube and Google Business need Mixpost Pro, which has a commercial license. Zilfu is AGPL-3.0 with every feature included.",
  },
  {
    question: "Can I post to X with Mixpost Cloud?",
    answer:
      "No. Mixpost's own FAQ says that X is only available on the self-hosted version. Zilfu posts to X on every hosted plan.",
  },
  {
    question: "Does Mixpost limit how many posts I can schedule?",
    answer:
      "On Mixpost Cloud, yes. You can have 100 posts in the queue on Spark, 500 on Momentum, 1,000 on Business and 5,000 on Agency. Zilfu has no limit on posts.",
  },
  {
    question: "What does Mixpost do that Zilfu doesn't?",
    answer:
      "It posts to Bluesky, Mastodon, Pixelfed and Google Business. It has an AI assistant that writes text and makes images. Its Enterprise version lets you sell the tool to your own customers. On Zilfu, you connect the AI assistant that you already use.",
  },
  {
    question: "What do I need to host each one myself?",
    answer:
      "Zilfu needs Docker and PostgreSQL, 2 GB of memory and a server with an Intel or AMD processor. It doesn't run on ARM yet. Mixpost needs PHP, MySQL or MariaDB, and Redis, and it also has a Docker setup. For both, you create your own developer app on each network.",
  },
];

export function meta() {
  return compareMeta({
    title: "Mixpost Alternative — Approvals, Inbox and X from $19/mo | Zilfu",
    description:
      "Mixpost sells approvals, the inbox and most networks in its paid versions. Zilfu includes them from $19/mo with unlimited teammates, and gives you every feature for free on your own server.",
    path: "/vs/mixpost",
    name: "Mixpost alternative",
    published: "2026-12-24",
    modified: "2026-12-28",
    faq,
  });
}

// Each row ends with the winner, or null for a tie.
const table: Comparison["table"] = [
  {
    title: "Hosted pricing",
    rows: [
      ["Cheapest plan", "$19 / month, 10 accounts", "$29 / month, 11 channels", "zilfu"],
      ["First teammate", "Included", "Needs Business, $79 / month", "zilfu"],
      ["Scheduled posts", "Unlimited", "100 to 5,000 in the queue", "zilfu"],
      ["150 accounts", "$179 / month", "$149 / month", "rival"],
      ["Free trial", "7 days, no card", "7 days, card needed", "zilfu"],
    ],
  },
  {
    title: "Hosted features",
    rows: [
      ["Posts wait for approval", "Every plan", "From Business, $79 / month", "zilfu"],
      ["Comment inbox", "Threads, Instagram, Facebook", "Coming soon", "zilfu"],
      ["API, webhooks and MCP", "Every plan", "From Momentum, $49 / month", "zilfu"],
      ["Link in bio", "Included", "Not listed", "zilfu"],
      ["AI writing and images", "None", "Credits included", "rival"],
    ],
  },
  {
    title: "Hosted channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest", "Yes", "Yes", null],
      ["X", "Every plan", "Self-hosted only", "zilfu"],
      ["YouTube", "Yes", "Yes", null],
      ["Bluesky, Mastodon, Google Business", "Not yet", "Yes", "rival"],
      ["Instagram Stories", "Yes", "Yes", null],
    ],
  },
  {
    title: "On your own server",
    rows: [
      ["Price with every network", "Free", "$299 once", "zilfu"],
      ["Updates", "Free", "1 year, then $299 a year", "zilfu"],
      ["Approvals, inbox and API", "Free", "Pro only", "zilfu"],
      ["License", "AGPL-3.0", "AGPL-3.0 Lite, commercial Pro", "zilfu"],
      ["Reselling to your customers", "No billing built in", "Enterprise, $1,199 once", "rival"],
    ],
  },
];

// Mixpost Cloud's prices, billed monthly, as of December 2026.
const mixpostPlans = [
  { name: "Spark", price: 29, channels: 11, users: 1 },
  { name: "Momentum", price: 49, channels: 24, users: 1 },
  { name: "Business", price: 79, channels: 48, users: 5 },
  { name: "Agency", price: 149, channels: 180, users: Infinity },
];

// Common setups, on the smallest plan that fits.
const scenarios = [
  { who: "One creator", setup: "1 person, 8 accounts", people: 1, accounts: 8 },
  { who: "One freelancer", setup: "1 person, 20 accounts", people: 1, accounts: 20 },
  { who: "Small team", setup: "4 people, 10 accounts", people: 4, accounts: 10 },
  { who: "Agency", setup: "8 people, 40 accounts", people: 8, accounts: 40 },
];

function price(scenario: (typeof scenarios)[number]) {
  const mixpost =
    mixpostPlans.find((candidate) => {
      return scenario.accounts <= candidate.channels && scenario.people <= candidate.users;
    }) ?? mixpostPlans[mixpostPlans.length - 1];

  const plan = planFor(scenario.accounts);

  return {
    mixpost,
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Team",
    figure: "Approvals from $19",
    body: "Every plan has unlimited people and roles. What a writer schedules waits until someone approves it.",
    rival: "teams and approvals start at $79/month on Cloud, with five people.",
  },
  {
    label: "Open source",
    figure: "One version, all of it free",
    body: "On your own server, Zilfu has every network, approvals, the inbox, analytics and the API.",
    rival: "Lite is free with fewer networks. The rest needs Pro, at $299 once.",
  },
  {
    label: "Posting",
    figure: "X included, no queue limit",
    body: "Schedule as many posts as you like, to X as well, on every hosted plan.",
    rival: "Cloud has no X, and holds 100 to 5,000 posts in the queue.",
  },
];

const steps = [
  {
    title: "Create your account",
    body: "Pick the plan that fits your account count, or install Zilfu on your own server.",
    time: "~20 seconds",
  },
  {
    title: "Connect your accounts",
    body: "Each network's official sign-in. No export or CSV.",
    time: "~30 seconds each",
  },
  {
    title: "Give everyone a role",
    body: "Invite writers as creators and clients as approvers. Nobody costs extra.",
    time: "~1 minute",
  },
];

const others = [
  ["Postiz", "/vs/postiz"],
  ["Buffer", "/vs/buffer"],
  ["Publer", "/vs/publer"],
] as const;

const comparison: Comparison = {
  name: "Mixpost",
  title: "Add one teammate and Mixpost Cloud costs $79.",
  rest: "Zilfu stays at $19.",
  lead: "Mixpost keeps approvals, the inbox and most networks for its paid versions. Zilfu has one version with all of it: free on your own server, or hosted from $19/month with unlimited people.",
  from: "From $29 / month",
  gist: {
    title: "Mixpost comes in editions.",
    rest: "Zilfu comes with everything.",
    body: "Add a second person on Mixpost Cloud, and the price goes to $79 a month. On your own server, Instagram needs the $299 version. Zilfu is flat from $19. Bring the whole team, route posts through approvals, send clients branded reports and automate it with the API. You can also run all of it on your own server, for free.",
  },
  table,
  verdict:
    "Mixpost takes extra networks and AI writing. Zilfu takes teams, X and a free version with everything in it.",
  disclaimer:
    "Published rates as of December 2026, billed monthly and before VAT: Spark $29, Momentum $49, Business $79 and Agency $149. Self-hosted licenses are paid once, for one domain. Accurate to the best of our knowledge; verify on each provider's website.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.mixpost.name,
      total: bill.mixpost.price,
      plan: bill.zilfu,
    };
  }),
  heroBill: 2,
  billNote:
    "Four common setups on the hosted versions, at December 2026 monthly rates. Mixpost is cheaper for one person with 11 accounts, and from 101 to 180 accounts.",
  reasons: {
    title: "When the feature you need is in the next version up.",
    lead: "The difference shows up when you add a second person, or want more than the free version.",
    items: reasons,
  },
  switching: "Let Mixpost publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
  articles: [["six open source schedulers", "/blog/open-source-social-media-scheduler"]],
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
