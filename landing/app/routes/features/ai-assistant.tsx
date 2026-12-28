import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Bubble, Note, PostRow } from "~/components/ui/mock";
import { Heading, Section } from "~/components/ui/section";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "night" };

const pageTitle = "Connect Claude and Other AI Assistants to Your Social Scheduler | Zilfu";

const description =
  "Plug Claude, Cursor, Codex or any MCP assistant into Zilfu and let it plan, draft and schedule posts from your own analytics and posting slots. Every plan.";

const faq = [
  {
    question: "What is the AI assistant connection?",
    answer:
      "Zilfu runs an MCP server, so AI assistants like Claude, ChatGPT or Codex can work inside your workspace: read your accounts and numbers, and create posts for you.",
  },
  {
    question: "Does Zilfu have its own AI writer?",
    answer:
      "No. Zilfu doesn't write posts itself. You bring the assistant you already use, and it works with your real accounts, slots and analytics.",
  },
  {
    question: "What can the assistant do?",
    answer:
      "Create posts as drafts, scheduled or published straight away, to several accounts at once; hand you a link to upload media; set up or remove posting slots; look up posts and their status; answer comments from Instagram, Facebook and Threads; and read account analytics to see what's working.",
  },
  {
    question: "How do I connect it?",
    answer:
      "Give your assistant one address, then sign in and approve it in the browser. It works in Claude, ChatGPT, Claude Code, Codex, Cursor and more, and Settings, AI agents has the steps for each. There is no key to copy.",
  },
  {
    question: "Is it safe?",
    answer:
      "It can never do more than you can. Every action is checked against your permissions, posts from someone without publish rights go to approval, and you can disconnect an assistant at any time.",
  },
  {
    question: "Which plans include it?",
    answer: "Every plan, starting at $19/month.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/ai-assistant",
    crumbs: [{ name: "AI assistant", path: "/features/ai-assistant" }],
    faq,
  });
}

const prompts = [
  "Which Instagram post did best last month? Plan three more like it.",
  "Fill next week's open slots with drafts. I'll check them tonight.",
  "Move everything on Friday to Saturday. The shop is closed.",
  "List the comments that need an answer and suggest a reply to each.",
  "What went out this week, and what failed?",
  "Set up posting times: weekdays at 8:30, Saturday at 10.",
];

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title={`Tell Claude: "Plan next week's posts."`}
          rest="Zilfu puts them on your calendar."
          lead="Connect Claude, ChatGPT, Cursor, Codex or any other MCP assistant. It reads what worked, finds your open slots and schedules the posts. It can never do more than you're allowed to."
          second={{ label: "Set it up", href: "/docs/mcp-connecting" }}
        >
          <Stage hour="night" className="px-4 py-12 sm:px-12 sm:py-20">
            <div className="mx-auto grid max-w-5xl items-center gap-8 text-left lg:grid-cols-2 lg:gap-14">
              <div className="grid gap-3">
                <Bubble from="you">
                  Which Instagram post did best last month? Plan three more like it in this week's
                  open slots.
                </Bubble>
                <Bubble from="them">
                  Your winter blend post won, at three times your usual views. It was a close-up
                  with a one-line caption, so I kept to that. Three posts are on your calendar:
                  Tuesday, Thursday and Saturday.
                </Bubble>
              </div>
              <div className="grid gap-3">
                <PostRow
                  photo="rosetta"
                  text="Forty rosettas before breakfast"
                  time="Tue 8:30"
                  on={["instagram"]}
                  className="lg:-rotate-1"
                />
                <PostRow
                  photo="swirl"
                  text="Cinnamon. Still warm. Till noon."
                  time="Thu 8:30"
                  on={["instagram"]}
                  className="lg:translate-x-5"
                />
                <PostRow
                  photo="yellow"
                  text="The yellow cup is back"
                  time="Sat 10:00"
                  on={["instagram"]}
                  className="lg:rotate-1"
                />
                <Note className="mt-2">Scheduled. Change any of them</Note>
              </div>
            </div>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "Two minutes to connect. No key to copy.",
          body: "Give your assistant one address, sign in and approve it in the browser. The steps for each app are inside Zilfu, and you can disconnect it just as fast.",
          points: ["Claude and ChatGPT", "Claude Code, Codex and Gemini CLI", "Cursor and VS Code"],
          link: { label: "Read the setup guide", to: "/docs/mcp-connecting" },
          visual: <Window name="agents" hour="day" />,
        },
        {
          title: "It drafts. You decide.",
          body: "Every action is checked against your own permissions. An assistant connected by someone without publish rights can't publish. Its posts wait for approval like everyone else's.",
          points: [
            "Drafts, scheduled or published, your choice",
            "Works with approvals and roles",
            "Disconnect it at any time",
          ],
          visual: (
            <Window
              name="approvals"
              hour="dusk"
              className="sm:h-96"
              shotClassName="w-[46rem] max-w-none sm:w-[60rem]"
            />
          ),
        },
      ]}
      swaps={{
        title: "You stop being the copy and paste.",
        rows: [
          [
            "Copying AI drafts into your scheduler one by one.",
            "Ask once. The posts land in Zilfu.",
          ],
          [
            "Pasting numbers into a chat so the AI can see them.",
            "It reads your analytics itself.",
          ],
          ["Telling it every posting time.", "It knows your slots."],
          ["An AI posting things nobody checked.", "No publish rights, no publishing."],
          ["Learning a new AI writer inside every app.", "Use the assistant you already pay for."],
        ],
      }}
      faq={faq}
      faqTitle="Before you plug it in."
      related={["/agents", "/features/api", "/features/analytics", "/features/scheduling"]}
      final={{
        title: "Say it once.",
        rest: "Find the week planned.",
        lead: "Connect your assistant during the trial and ask it for one week of posts. Seven days free, no card.",
      }}
    >
      <Section>
        <Heading title="Steal these." rest="They work as written." />
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {prompts.map((prompt) => {
            return (
              <li
                key={prompt}
                className="rounded-3xl rounded-bl-md bg-mist p-6 text-xl leading-snug font-medium tight text-pretty sm:p-7"
              >
                {prompt}
              </li>
            );
          })}
        </ul>
      </Section>
    </FeaturePage>
  );
}
