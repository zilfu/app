import { compareMeta } from "~/components/compare/compare-meta";
import { ComparePage, type Comparison } from "~/components/compare/compare-page";
import { planFor } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const faq = [
  {
    question: "Is Zilfu a good Postiz alternative?",
    answer:
      "Yes, if a client or a manager has to approve posts before they go out. In Zilfu, a post by a writer stays on hold until someone approves it, on every plan. Postiz is the better choice if you need networks such as Bluesky, Mastodon or Reddit, or want AI to make images and videos for you.",
  },
  {
    question: "How much does Postiz cost?",
    answer:
      "As of December 2026, the hosted version costs $29 a month for 5 channels and one person, $39 for 10 channels with a team, $49 for 30 channels and $99 for 100 channels. Paying yearly is cheaper: $23, $31, $39 and $79 a month. Zilfu costs $19 a month for 10 accounts, $39 for 30, $79 for 100 and $179 for 300, always with unlimited people.",
  },
  {
    question: "Does Postiz have an approval workflow?",
    answer:
      "It has a preview page. You send a link, and anyone who has it can read the post and leave a comment without an account. Its documentation says that there is no approved flag that blocks publishing, so someone on your team still has to schedule the post by hand. In Zilfu, the post goes out at its planned time as soon as it's approved, and never goes out if nobody approves it.",
  },
  {
    question: "Are Zilfu and Postiz both open source?",
    answer:
      "Yes. Both use the AGPL-3.0 license, and both are free on your own server with their features included. You still need your own developer app for each network, whichever one you choose.",
  },
  {
    question: "Which one is easier to self-host?",
    answer:
      "Zilfu needs one database, PostgreSQL, next to the app. Postiz needs PostgreSQL, Redis and Temporal, which its Docker setup includes. Both ask for at least 2 GB of memory. Zilfu needs a server with an Intel or AMD processor and doesn't run on ARM yet.",
  },
  {
    question: "What does Postiz do that Zilfu doesn't?",
    answer:
      "It posts to more than 30 networks, including Bluesky, Mastodon, Reddit, Discord and Google Business. Its plans include AI images, AI videos and video clipping. Postiz is also the older project with the larger community. Zilfu became public in December 2026.",
  },
  {
    question: "Which networks does Zilfu support?",
    answer: "Instagram, Facebook, Threads, TikTok, YouTube, LinkedIn, Pinterest and X.",
  },
];

export function meta() {
  return compareMeta({
    title: "Postiz Alternative — Approvals That Hold Posts, from $19/mo | Zilfu",
    description:
      "Zilfu and Postiz are both open source and free to self-host. Zilfu holds posts until someone approves them and starts at $19/mo for 10 accounts with unlimited teammates. Postiz covers more networks.",
    path: "/vs/postiz",
    name: "Postiz alternative",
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
      ["Cheapest plan", "$19 / month, 10 accounts", "$29 / month, 5 channels", "zilfu"],
      ["First teammate", "Included", "Needs Team, $39 / month", "zilfu"],
      ["30 accounts", "$39 / month", "$49 / month", "zilfu"],
      ["100 accounts", "$79 / month", "$99 / month", "zilfu"],
    ],
  },
  {
    title: "Approvals & clients",
    rows: [
      ["Posts wait for approval", "Every plan", "No, comments only", "zilfu"],
      ["Reviewing without a login", "Approve from a link", "Comment from a link", "zilfu"],
      ["Link for clients to connect accounts", "Included", "Included", null],
    ],
  },
  {
    title: "Channels",
    rows: [
      ["Instagram, TikTok, LinkedIn, Facebook", "Yes", "Yes", null],
      ["Threads, Pinterest, X", "Yes", "Yes", null],
      ["YouTube", "Yes", "Yes", null],
      ["Bluesky, Mastodon, Reddit", "Not yet", "Yes", "rival"],
      ["Instagram Stories", "Yes", "Yes", null],
    ],
  },
  {
    title: "Engagement & content",
    rows: [
      ["Comment inbox", "Threads, Instagram, Facebook", "Named, not in its docs", null],
      ["Link in bio", "Included", "Not listed", "zilfu"],
      ["AI images and videos", "None", "Monthly allowance", "rival"],
    ],
  },
  {
    title: "Self-hosting & automation",
    rows: [
      ["License", "AGPL-3.0", "AGPL-3.0", null],
      ["Price on your own server", "Free, every feature", "Free, every feature", null],
      ["Services to run", "PostgreSQL", "PostgreSQL, Redis, Temporal", "zilfu"],
      ["API, CLI, webhooks and MCP", "Every plan", "Every plan", null],
    ],
  },
];

// Postiz's prices, billed monthly, as of December 2026.
const postizPlans = [
  { name: "Standard", price: 29, channels: 5, users: 1 },
  { name: "Team", price: 39, channels: 10, users: Infinity },
  { name: "Pro", price: 49, channels: 30, users: Infinity },
  { name: "Ultimate", price: 99, channels: 100, users: Infinity },
];

// Common setups, on the smallest plan that fits.
const scenarios = [
  { who: "One creator", setup: "1 person, 5 accounts", people: 1, accounts: 5 },
  { who: "Small team", setup: "4 people, 10 accounts", people: 4, accounts: 10 },
  { who: "Growing agency", setup: "4 people, 25 accounts", people: 4, accounts: 25 },
  { who: "Larger agency", setup: "8 people, 80 accounts", people: 8, accounts: 80 },
];

function price(scenario: (typeof scenarios)[number]) {
  const postiz =
    postizPlans.find((candidate) => {
      return scenario.accounts <= candidate.channels && scenario.people <= candidate.users;
    }) ?? postizPlans[postizPlans.length - 1];

  const plan = planFor(scenario.accounts);

  return {
    postiz,
    zilfu: plan,
  };
}

const reasons = [
  {
    label: "Approvals",
    figure: "Nothing goes out unchecked",
    body: "What a writer schedules waits until someone approves it. If nobody does, it never goes out.",
    rival: "clients can comment on a preview, but approval doesn't block publishing.",
  },
  {
    label: "Team",
    figure: "Teammates from $19",
    body: "Writers, reviewers and clients are included on every plan, each with their own role.",
    rival: "the $29 plan is for one person, and teams start at $39/month.",
  },
  {
    label: "Self-hosting",
    figure: "One database to look after",
    body: "Zilfu runs with Docker and PostgreSQL, so there is less to update, back up and repair.",
    rival: "also free to host, but it needs PostgreSQL, Redis and Temporal.",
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
  ["Mixpost", "/vs/mixpost"],
  ["Buffer", "/vs/buffer"],
  ["Publer", "/vs/publer"],
] as const;

const comparison: Comparison = {
  name: "Postiz",
  title: "On Zilfu, a post waits until someone says yes.",
  rest: "On Postiz, it goes out anyway.",
  lead: "Both are open source, and both are free on your own server. In Zilfu, what your writers schedule stays on hold until someone approves it, and hosted plans start at $19/month for 10 accounts with unlimited people. Postiz covers more networks.",
  from: "From $29 / month",
  gist: {
    title: "Postiz reaches more networks.",
    rest: "Zilfu keeps your posts under control.",
    body: "When clients or managers have a say, a comment isn't enough. A post should wait until they agree. Zilfu is flat from $19. Bring the whole team, route posts through approvals, send clients branded reports and automate it with the API. You can also run all of it on your own server, for free.",
  },
  table,
  verdict:
    "Postiz takes network breadth and AI media. Zilfu takes approvals, the entry price and a simpler server.",
  disclaimer:
    "Published rates as of December 2026, billed monthly: Standard $29, Team $39, Pro $49 and Ultimate $99. Billed yearly, they are $23, $31, $39 and $79 a month. Postiz names an inbox on its website, but its documentation doesn't describe one. Accurate to the best of our knowledge; verify on each provider's website.",
  bills: scenarios.map((scenario) => {
    const bill = price(scenario);

    return {
      who: scenario.who,
      setup: scenario.setup,
      tier: bill.postiz.name,
      total: bill.postiz.price,
      plan: bill.zilfu,
    };
  }),
  heroBill: 1,
  billNote: "Four common setups on the hosted versions, at December 2026 monthly rates.",
  reasons: {
    title: "When a comment isn't an approval.",
    lead: "The difference shows up when other people have a say in what you post.",
    items: reasons,
  },
  switching: "Let Postiz publish what's queued, or rebuild the queue in Zilfu in minutes.",
  steps,
  faq,
  others,
  articles: [
    ["six open source schedulers", "/blog/open-source-social-media-scheduler"],
    ["nine Postiz alternatives", "/blog/best-postiz-alternatives"],
  ],
};

export default function Page() {
  return <ComparePage comparison={comparison} />;
}
