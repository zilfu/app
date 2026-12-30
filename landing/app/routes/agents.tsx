import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Code, Window } from "~/components/page/visuals";
import { Heading, Section } from "~/components/ui/section";
import type { PageHandle } from "~/layouts/app-layout";
import { siteOrigin } from "~/lib/meta";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "ink" };

const pageTitle = "Social Media CLI for AI Agents: Schedule & Publish | Zilfu";

const description =
  "Let your AI agent run your social: sixteen commands to schedule, publish and analyse across 9 networks. Nothing publishes until you approve. Plans from $19/month.";

const install = "npm install -g @zilfu/cli";

const faq = [
  {
    question: "Which AI assistants and agents work with Zilfu?",
    answer:
      "Anything that can run a shell command: Claude Code, an agent framework, a cron job, a CI step. There is no SDK to install and no integration to build. The agent runs a command and reads the output. A hosted MCP server and a REST API are there too, if your agent would rather use one of those.",
  },
  {
    question: "Why a CLI rather than just an API?",
    answer:
      "Because a CLI is the interface most agents already know how to use. No SDK, no generated client, no auth flow to implement. Every command that talks to the API also takes --json, so what comes back parses without scraping a table.",
  },
  {
    question: "Is it safe to let an AI agent post for me?",
    answer:
      "You decide how much rope it gets. Tokens are scoped to your account and revocable any time. Ask the agent for drafts and nothing goes live until you approve, or invite it as a teammate without publish permission and everything it creates goes to the approval queue. Every action shows up in your calendar, so nothing publishes silently.",
  },
  {
    question: "Which plans include the CLI?",
    answer:
      "Every plan, starting at $19/month. All sixteen commands are included, with unlimited posts. Higher tiers raise how many accounts you can connect.",
  },
  {
    question: "How does the agent authenticate?",
    answer:
      "Run zilfu login --web to authorise in the browser, or set the ZILFU_TOKEN environment variable for a headless agent. One token covers every workspace you belong to, and works on the CLI and the API alike.",
  },
  {
    question: "Which social networks can an agent publish to?",
    answer:
      "All nine Zilfu supports: Instagram, TikTok, YouTube, Facebook, LinkedIn, Pinterest, Threads, X and Bluesky, including multi-account posting, media uploads, and multi-part threads where the network supports them. A YouTube video sent from the CLI stays private until you change that on YouTube. Over MCP or the API, the agent can also make it public or unlisted.",
  },
  {
    question: "Can it read analytics back?",
    answer:
      "Yes: per space, per account, or per published post, so an agent can look at what landed last month before it plans next month. A metric the network doesn't report prints as a dash, and null in JSON, rather than a zero your agent would repeat as fact.",
  },
  {
    question: "What about rate limits?",
    answer:
      "The CLI and the API share per-token rate limits sized for real agent workflows, documented in the docs. Building something heavier? Get in touch and we'll work out the right ceiling.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/agents",
    crumbs: [{ name: "AI agents CLI", path: "/agents" }],
    faq,
    schema: [
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Zilfu CLI",
          applicationCategory: "DeveloperApplication",
          operatingSystem: "macOS, Linux, Windows",
          url: `${siteOrigin}/agents`,
          offers: { "@type": "Offer", price: "19", priceCurrency: "USD" },
        },
      },
    ],
  });
}

const ask = `> Take Friday's changelog, write it up for LinkedIn and X,
  attach the hero image and schedule both for 6pm.

# Your agent runs:
$ zilfu accounts list --space 1 --json
$ zilfu media upload --file ./assets/hero.png
$ zilfu posts create --space 1 --account 12 --account 15 \\
    --text "This week: realtime comments, faster analytics" \\
    --account-text 15="Three shipped this week. The long version" \\
    --at 2027-01-08T18:00:00Z

id   account_id  status     scheduled_at
502  12          scheduled  2027-01-08T18:00:00Z
503  15          scheduled  2027-01-08T18:00:00Z`;

const week = `# A week of content, in four lines of shell
for d in 11 12 13 14 15; do
  zilfu posts create --space 1 --account 12 \\
    --text "Day $d" --at "2027-01-\${d}T09:00:00Z"
done`;

const thread = `# A native thread, with a comment queued behind it
$ zilfu posts create --space 1 --account 12 \\
    --text "Three things we learned shipping a CLI:" \\
    --reply "1. Tool names are a UX surface." \\
    --reply "2. Structured output beats prose." \\
    --comment "Full write-up in the replies." --comment-delay 2`;

const release = `# Post when a release ships
on:
  release:
    types: [published]
jobs:
  announce:
    runs-on: ubuntu-latest
    steps:
      - run: npm install -g @zilfu/cli
      - run: >
          zilfu posts create --space 1 --account 12
          --text "\${{ github.event.release.tag_name }} is out."
        env:
          ZILFU_TOKEN: \${{ secrets.ZILFU_TOKEN }}`;

const commands: {
  noun?: string;
  verb: string;
  summary: string;
  example: string;
}[] = [
  {
    noun: "posts",
    verb: "create",
    summary: "Schedule, draft or publish now",
    example: '--space 1 --account 12 --text "Hi"',
  },
  {
    noun: "posts",
    verb: "list",
    summary: "The queue, by status and date",
    example: "--space 1 --status pending_approval",
  },
  {
    noun: "posts",
    verb: "delete",
    summary: "Pull a post before it goes out",
    example: "--space 1 --post 502",
  },
  {
    noun: "media",
    verb: "upload",
    summary: "A local file in, a reusable URL out",
    example: "--file ./hero.png",
  },
  {
    noun: "analytics",
    verb: "overview",
    summary: "One summary row per account",
    example: "--space 1 --json",
  },
  {
    noun: "analytics",
    verb: "account",
    summary: "The full report for one account",
    example: "--space 1 --account 12",
  },
  {
    noun: "analytics",
    verb: "posts",
    summary: "Every published post, ranked",
    example: "--space 1 --account 12 --sort interactions",
  },
  {
    noun: "spaces",
    verb: "list",
    summary: "Every space the token can reach",
    example: "--json",
  },
  {
    noun: "slots",
    verb: "list",
    summary: "Your recurring weekly posting times",
    example: "--space 1",
  },
  {
    noun: "slots",
    verb: "create",
    summary: "Add a time on one or more days",
    example: "--space 1 --days mon,wed,fri --time 09:00",
  },
  {
    noun: "slots",
    verb: "delete",
    summary: "Remove a posting slot",
    example: "--space 1 --slot 7",
  },
  {
    noun: "accounts",
    verb: "list",
    summary: "Connected accounts, with their ids",
    example: "--space 1",
  },
  { verb: "login", summary: "Sign in via browser or token", example: "--web" },
  { verb: "whoami", summary: "Who the current token belongs to", example: "" },
  { verb: "health", summary: "Is the API up? No auth needed", example: "" },
  { verb: "logout", summary: "Forget the stored credentials", example: "" },
];

const doors = [
  {
    title: "Hosted MCP server",
    text: "For agents that speak MCP rather than shell. Twenty-five tools that cover the same ground, plus editing and retrying posts and answering comments.",
    code: "app.zilfu.app/mcp/social-media",
    to: "/features/ai-assistant",
  },
  {
    title: "REST API",
    text: "The same endpoints the app runs on. Bearer-token auth, JSON in and out, on every plan.",
    code: "POST /api/spaces/{space}/posts",
    to: "/features/api",
  },
  {
    title: "Webhooks",
    text: "Eight signed events as they happen: publishes, failures, new comments, accounts dropping.",
    code: "post.published, post.failed, +6",
    to: "/docs/webhooks",
  },
];

const link = "font-medium text-azure underline-offset-4 hover:underline";

function Install() {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      className="mx-auto mb-3 flex h-13 max-w-full cursor-pointer items-center gap-3 rounded-full bg-white/12 px-6 font-mono text-[0.9375rem] text-white ring-1 ring-white/25 transition-colors hover:bg-white/20"
      onClick={async () => {
        await navigator.clipboard.writeText(install);
        setCopied(true);
      }}
    >
      <span className="truncate">{install}</span>
      {copied ? <Check className="size-4 shrink-0" /> : <Copy className="size-4 shrink-0" />}
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}

function Commands() {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);

  const shown = commands.filter((command) => {
    const text = `zilfu ${command.noun ?? ""} ${command.verb} ${command.summary}`.toLowerCase();

    return words.every((word) => {
      return text.includes(word);
    });
  });

  return (
    <Section>
      <div className="flex flex-wrap items-end justify-between gap-8">
        <Heading
          title="Sixteen commands."
          rest="That's the whole thing."
          lead="Small enough for an agent to learn from the help text in one read. Go on, type one."
          className="max-w-2xl"
        />
        <label className="block w-full sm:w-80">
          <span className="sr-only">Filter commands</span>
          <input
            type="search"
            value={query}
            placeholder="Try slots"
            className="h-13 w-full rounded-full bg-mist px-6 text-lg outline-offset-2 placeholder:text-slate focus-visible:outline-2 focus-visible:outline-azure"
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
        </label>
      </div>
      <ul className="mt-10 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {shown.map((command) => {
          const name = [command.noun, command.verb].filter(Boolean).join(" ");

          return (
            <li key={name} className="flex flex-col rounded-3xl bg-mist p-6 sm:min-h-44">
              <p className="font-mono text-lg font-semibold">
                <span className="text-slate">zilfu</span> {name}
              </p>
              <p className="mt-1.5 text-pretty text-slate">{command.summary}</p>
              {command.example && (
                <p className="mt-auto pt-5 font-mono text-[0.8125rem] leading-snug break-words text-azure">
                  {command.example}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-slate" aria-live="polite">
        {shown.length === 0 && `No command matches "${query}". Sixteen is all there is. `}
      </p>
      <p className="leading-relaxed text-pretty text-slate">
        Published on npm as{" "}
        <a href="https://www.npmjs.com/package/@zilfu/cli" className={link}>
          @zilfu/cli
        </a>
        . Every flag is in the{" "}
        <Link to="/docs/cli-commands" className={link}>
          command reference
        </Link>
        . Using Claude Code? Follow the{" "}
        <Link to="/blog/how-to-schedule-social-media-posts-with-claude-code" className={link}>
          step-by-step guide
        </Link>
        .
      </p>
    </Section>
  );
}

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="Your deploys run themselves."
          rest="Why are you still posting by hand?"
          lead="Zilfu is the social media CLI your AI agent can run. One install, and it plans, schedules and measures a month across nine networks. Nothing goes live until you say so."
          second={{ label: "Read the CLI docs", href: "/docs/cli-getting-started" }}
        >
          <Stage
            tone="ink"
            decorative={false}
            className="grid grid-cols-1 gap-3 px-4 py-10 sm:px-14 sm:py-16"
          >
            <Install />
            <Code title="Just ask" className="mx-auto w-full max-w-4xl text-left">
              {ask}
            </Code>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "No publish rights, no publishing.",
          body: "Invite your agent as a teammate who can't publish. Everything it writes lands in the approval queue, where a person approves it, comments on it or sends it back. Nothing goes out at 3am behind your back.",
          points: [
            "Tokens you can revoke at any time",
            "Every action shows up in your calendar",
            "Or ask for drafts only, and publish them yourself",
          ],
          link: { label: "How approvals work", to: "/features/approvals" },
          visual: (
            <Window
              name="approvals"
              tone="navy"
              className="sm:h-96"
              shotClassName="w-[46rem] max-w-none sm:w-[60rem]"
            />
          ),
        },
      ]}
      swaps={{
        title: "Glue code.",
        rest: "Delete it.",
        rows: [
          ["Scraping a dashboard for what went out.", "Every command takes --json."],
          ["An SDK, a client and an OAuth flow.", "npm install, then zilfu login."],
          ["A browser session on a server.", "ZILFU_TOKEN in an env var."],
          ["One script per network.", "Nine networks, one command."],
          ["A zero your agent repeats as fact.", "A dash when the network doesn't say."],
        ],
      }}
      faq={faq}
      faqTitle="Before you hand over the keys."
      related={[
        "/features/ai-assistant",
        "/features/api",
        "/features/approvals",
        "/features/analytics",
      ]}
      final={{
        title: "One install.",
        rest: "One less tab to open.",
        lead: "Give your agent a token and a week to fill. Seven days free, no card.",
      }}
    >
      <Section>
        <Heading title="Copy, paste, done." rest="Three to start with." />
        <div className="mt-10 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="grid grid-cols-1 gap-3">
            <Code title="A whole week in a loop">{week}</Code>
            <Code title="A native thread">{thread}</Code>
          </div>
          <Code title=".github/workflows/announce.yml">{release}</Code>
        </div>
      </Section>
      <Commands />
      <Section>
        <Heading title="Not a shell person?" rest="Three more doors." />
        <ul className="mt-10 grid gap-3 md:grid-cols-3">
          {doors.map((door) => {
            return (
              <li key={door.title}>
                <Link
                  to={door.to}
                  className="flex h-full min-h-64 flex-col rounded-3xl bg-mist p-7 transition-colors hover:bg-frost"
                >
                  <h3 className="text-[1.75rem] heading">{door.title}</h3>
                  <p className="mt-3 leading-relaxed text-pretty text-slate">{door.text}</p>
                  <p className="mt-auto pt-8 font-mono text-[0.8125rem] break-words text-azure">
                    {door.code}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>
    </FeaturePage>
  );
}
