import { Button } from "@zilfu/design/button";
import { cn } from "@zilfu/design/utils";
import {
  AtSign,
  BellRing,
  CalendarDays,
  Check,
  Clock,
  Code,
  Images,
  Info,
  Plus,
  Share2,
} from "lucide-react";
import { FaXTwitter } from "react-icons/fa6";
import { Link } from "react-router";
import { FinalCta } from "~/components/final-cta";
import { openGraphImage, siteOrigin } from "~/lib/meta";

const pageTitle = "X Scheduler for Accounts Already Connected | Zilfu";

const description =
  "Zilfu schedules X posts with images and video for accounts that were connected in the past. New X accounts can't be connected right now. See what works.";

const url = `${siteOrigin}/channels/x`;

const image = openGraphImage("/channels/x");

const faq = [
  {
    question: "Can I connect a new X account?",
    answer:
      "No, not right now. X accounts that were connected in the past keep working, and you can reconnect them if they drop. If you need to add an X account today, choose a tool that supports it.",
  },
  {
    question: "Does Zilfu include X analytics?",
    answer:
      "Not at the moment. Collecting X analytics is paused, so new posts on X don't get numbers. Analytics for Instagram, Facebook, Threads, TikTok, LinkedIn and Pinterest work as normal.",
  },
  {
    question: "What kinds of X posts can I schedule?",
    answer:
      "Text posts, posts with images, and posts with a video of up to 140 seconds. Every post needs some text, up to 280 characters.",
  },
  {
    question: "How are characters counted?",
    answer:
      "The way X counts them. An emoji counts as two characters, so the counter in Zilfu shows what X will count.",
  },
  {
    question: "Which networks can I connect today?",
    answer: "Instagram, Facebook, Threads, TikTok, LinkedIn and Pinterest.",
  },
  {
    question: "Can I change a post after scheduling it?",
    answer:
      "Yes. Edit the text, swap the media, move the time or cancel it, right up until it posts.",
  },
];

export function meta() {
  return [
    { title: pageTitle },
    { name: "description", content: description },
    { name: "robots", content: "index,follow" },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: pageTitle },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "Zilfu" },
    { property: "og:image", content: image },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: pageTitle },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Zilfu", item: `${siteOrigin}/` },
          { "@type": "ListItem", position: 2, name: "X", item: url },
        ],
      },
    },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map((item) => {
          return {
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          };
        }),
      },
    },
  ];
}

// Photos are hotlinked from Unsplash, as its guidelines ask.
const tiles = [
  "1676125105332-608345abe20e",
  "1764072396689-953cc059db86",
  "1764507768733-667e135d8cb9",
  "1610206349499-c932c3b3aacb",
  "1771523351104-03d9c2cc347c",
  "1721328004336-c19ee38adcd1",
];

function Tile({ tone, className }: { tone: string; className?: string }) {
  return (
    <img
      src={`https://images.unsplash.com/photo-${tone}?w=480&q=70&auto=format&fit=crop`}
      alt=""
      loading="lazy"
      className={cn("block rounded-md bg-muted object-cover", className)}
    />
  );
}

function Badge({ children, muted = false }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-[11px] font-medium",
        muted ? "bg-muted text-muted-foreground" : "bg-primary/15 text-primary",
      )}
    >
      {children}
    </span>
  );
}

function Avatar({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-[11px] font-semibold text-background",
        className,
      )}
    >
      L
    </span>
  );
}

function Handle({ when }: { when?: string }) {
  return (
    <p className="flex min-w-0 items-center gap-1 text-xs">
      <span className="truncate font-medium">Lumen Studio</span>
      <span className="truncate text-muted-foreground">@lumenstudio</span>
      {when && <span className="shrink-0 text-muted-foreground">· {when}</span>}
    </p>
  );
}

function PhotoPost({
  tone,
  when,
  status,
}: {
  tone: string;
  when: string;
  status: "Scheduled" | "In review";
}) {
  return (
    <div className="relative aspect-4/5 overflow-hidden rounded-xl">
      <Tile tone={tone} className="size-full rounded-none" />
      <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/50 px-2 py-0.5 text-[11px] text-white backdrop-blur">
        <span
          className={cn(
            "size-1.5 rounded-full",
            status === "In review" ? "bg-amber-400" : "bg-primary",
          )}
        />
        {when}
      </span>
    </div>
  );
}

function TextPost({ when, children }: { when: string; children: string }) {
  return (
    <div className="flex aspect-4/5 flex-col rounded-xl border bg-muted/20 p-4">
      <p className="text-sm leading-6">{children}</p>
      <span className="mt-auto w-fit">
        <Badge>{when}</Badge>
      </span>
    </div>
  );
}

const upNext = [
  { slot: "Mon 9:00", text: "Unpopular opinion: the wonky pieces are the best pieces." },
  { slot: "Wed 18:00", text: "Glaze test results are in. Which one ships?" },
  { slot: "Fri 9:00", text: "Studio open day, Saturday from 10." },
];

function AppPreview() {
  return (
    <div className="rounded-3xl border bg-muted/20 p-2 sm:p-3" aria-hidden>
      <div className="max-h-[28rem] overflow-hidden rounded-2xl border bg-background mask-b-from-60% p-4 text-left sm:max-h-[34rem] sm:p-5">
        <div className="flex items-center gap-3">
          <Avatar className="size-9 text-xs" />
          <div>
            <p className="text-sm font-medium">Lumen Studio</p>
            <p className="text-xs text-muted-foreground">@lumenstudio</p>
          </div>
          <span className="ml-auto rounded-lg border px-2.5 py-1 text-xs text-muted-foreground">
            This week
          </span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="col-span-2 flex flex-col rounded-xl border bg-muted/20 p-4 sm:p-5">
            <p className="text-xs text-muted-foreground">Up next</p>
            <ul className="mt-3 divide-y">
              {upNext.map((post) => {
                return (
                  <li key={post.slot} className="py-3">
                    <p className="text-xs text-primary tabular-nums">{post.slot}</p>
                    <p className="mt-1 text-sm">{post.text}</p>
                  </li>
                );
              })}
            </ul>
          </div>
          <PhotoPost tone={tiles[4]} when="Wed 18:00" status="Scheduled" />
          <PhotoPost tone={tiles[5]} when="Thu 12:00" status="In review" />
          <PhotoPost tone={tiles[1]} when="Fri 18:00" status="Scheduled" />
          <TextPost when="Sat 9:00">Kiln's on. Doors open at 10.</TextPost>
          <PhotoPost tone={tiles[2]} when="Sat 10:00" status="Scheduled" />
          <TextPost when="Sun 17:00">Last call for the spring glazes.</TextPost>
        </div>
      </div>
    </div>
  );
}

const chip =
  "rounded-full border bg-background/90 px-3 py-1.5 text-xs font-medium shadow-lg shadow-black/30 backdrop-blur";

const hand = [
  {
    slot: "Mon 9:00",
    text: "Unpopular opinion: the wonky pieces are the best pieces.",
    turn: "-rotate-8 translate-y-3",
  },
  {
    slot: "Wed 18:00",
    text: "Glaze test results are in. Which one ships?",
    photo: tiles[4],
    turn: "z-10 -translate-y-2",
  },
  {
    slot: "Fri 9:00",
    text: "Studio open day, Saturday from 10.",
    photo: tiles[2],
    turn: "rotate-8 translate-y-3",
  },
];

function PlanVisual() {
  return (
    <div className="flex items-center -space-x-5">
      {hand.map((card) => {
        return (
          <div key={card.slot} className={cn("relative w-36 sm:w-40", card.turn)}>
            <div className="rounded-xl border bg-background p-3 shadow-xl shadow-black/40">
              <div className="flex items-center gap-1.5">
                <Avatar className="size-5 text-[9px]" />
                <span className="truncate text-[11px] font-medium">@lumenstudio</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{card.text}</p>
              {card.photo && (
                <Tile tone={card.photo} className="mt-2.5 aspect-video w-full rounded-lg" />
              )}
            </div>
            <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border bg-background px-2 py-0.5 text-[11px] font-medium whitespace-nowrap tabular-nums">
              {card.slot}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Emoji({ children }: { children: string }) {
  return <span className="rounded bg-primary/20 px-0.5">{children}</span>;
}

function CountVisual() {
  const used = 67;

  const limit = 280;

  const circumference = 2 * Math.PI * 9;

  return (
    <div className="relative">
      <div className="w-60 rounded-xl border bg-background p-3.5 shadow-xl shadow-black/40">
        <div className="flex gap-2.5">
          <Avatar />
          <p className="text-xs leading-5 text-muted-foreground">
            New glazes drop Friday at 6pm <Emoji>🏺</Emoji> Twelve pieces, all made by hand{" "}
            <Emoji>✨</Emoji>
          </p>
        </div>
        <div className="mt-3 flex items-center justify-end gap-2">
          <span className="text-xs font-medium tabular-nums">
            {used}
            <span className="text-muted-foreground"> / {limit}</span>
          </span>
          <svg viewBox="0 0 24 24" className="size-5 -rotate-90">
            <circle cx="12" cy="12" r="9" fill="none" className="stroke-muted" strokeWidth="3" />
            <circle
              cx="12"
              cy="12"
              r="9"
              fill="none"
              className="stroke-primary"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - used / limit)}
            />
          </svg>
        </div>
      </div>
      <span className={cn(chip, "absolute -top-8 -right-10 flex rotate-3 items-center gap-1.5")}>
        Emoji count as <span className="text-primary">2</span>
      </span>
      <span className={cn(chip, "absolute -bottom-8 -left-12 flex -rotate-3 items-center gap-1.5")}>
        <Check className="size-3.5 text-primary" />
        Same count as X
      </span>
    </div>
  );
}

function MediaVisual() {
  return (
    <div className="w-64 rounded-xl border bg-background p-3 shadow-xl shadow-black/40">
      <Handle />
      <p className="mt-1 text-xs leading-5 text-muted-foreground">Four glazes, one shelf.</p>
      <div className="mt-2.5 grid aspect-video grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden rounded-xl">
        {[tiles[4], tiles[5], tiles[1], tiles[0]].map((tone) => {
          return <Tile key={tone} tone={tone} className="size-full rounded-none" />;
        })}
      </div>
    </div>
  );
}

function ApprovalVisual() {
  return (
    <div className="relative">
      <div className="w-56 rounded-xl border bg-background p-3.5 shadow-xl shadow-black/40">
        <Handle when="Fri 9:00" />
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Nine test pieces, three glazes, one kiln. The winner ships Friday.
        </p>
      </div>
      <span className={cn(chip, "absolute -top-6 -right-10 flex rotate-3 items-center gap-1.5")}>
        <Check className="size-3.5 text-primary" />
        Approved by the client
      </span>
    </div>
  );
}

const showcase = [
  {
    title: "Plan the week in one sitting",
    body: "Write a week of posts at once and spread them across the days, each posting at its own time.",
    visual: <PlanVisual />,
  },
  {
    title: "Counted the way X counts",
    body: "The character count matches X's own, emoji included, so you know a post fits before you schedule it.",
    visual: <CountVisual />,
  },
  {
    title: "Images and video, natively",
    body: "Attach photos or a video and they upload straight to X, not as a link to somewhere else.",
    visual: <MediaVisual />,
  },
  {
    title: "A yes before it posts",
    body: "Send a post to a teammate or a client for approval, and it only goes out once they agree.",
    visual: <ApprovalVisual />,
  },
];

const details = [
  {
    icon: AtSign,
    title: "Accounts already connected",
    body: "They keep posting, and you can reconnect one if it drops. New X accounts can't be added.",
  },
  {
    icon: Clock,
    title: "Posting slots",
    body: "Set your usual times once and new posts fill the next free one.",
  },
  {
    icon: Images,
    title: "Photos and video",
    body: "Post text on its own, or add photos or a video.",
  },
  {
    icon: Share2,
    title: "Post everywhere at once",
    body: "Send the same post to Instagram, TikTok, Facebook, LinkedIn, Threads and Pinterest.",
  },
  {
    icon: BellRing,
    title: "Failure alerts",
    body: "If a post can't go out, you get an email instead of a gap in your feed.",
  },
  {
    icon: Code,
    title: "API, CLI and MCP",
    body: "Schedule from your own tools or an AI assistant like Claude.",
    to: "/docs/mcp-overview",
  },
];

function Ctas() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button asChild size="lg" className="px-4">
        <Link to="/docs/x">Read the X guide</Link>
      </Button>
      <Button asChild size="lg" variant="outline" className="px-4">
        <Link to="/docs/networks">See networks you can connect</Link>
      </Button>
    </div>
  );
}

function SectionHeading({ title, lead }: { title: React.ReactNode; lead?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h2>
      {lead && <p className="mt-4 text-lg text-pretty text-muted-foreground">{lead}</p>}
    </div>
  );
}

function FeatureLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={href}
      className="whitespace-nowrap text-foreground decoration-muted-foreground/40 underline-offset-[6px] hover:underline"
    >
      <span className="mr-2 inline-grid size-[1.15em] translate-y-[-0.08em] place-items-center rounded-md border bg-muted align-middle text-muted-foreground">
        <Icon className="size-[0.6em]" aria-hidden />
      </span>
      {children}
    </Link>
  );
}

export default function Page() {
  return (
    <>
      <main id="main-content" className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <section className="pt-16 text-center sm:pt-24">
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <FaXTwitter className="size-4" aria-hidden />X scheduler
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
            Schedule X posts, images and video
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-pretty text-muted-foreground">
            For X accounts that are already connected to Zilfu. Write the week in one sitting and
            Zilfu posts it on time, with your media.
          </p>
          <p className="mx-auto mt-6 flex w-fit max-w-xl items-start gap-2.5 rounded-2xl border bg-muted/30 px-4 py-3 text-left text-sm leading-6">
            <Info className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span>
              New X accounts can't be connected right now, and X analytics are paused. Accounts
              connected in the past keep posting.
            </span>
          </p>
          <div className="mt-10">
            <Ctas />
          </div>
          <div className="mt-16 sm:mt-20">
            <AppPreview />
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-8 py-24 sm:py-32 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <FaXTwitter className="size-8 text-foreground" aria-hidden />
            <h2 className="mt-6 max-w-64 text-2xl leading-tight font-medium tracking-tight text-balance">
              Having a take is the <span className="text-muted-foreground">easy part.</span>
            </h2>
            <p className="mt-4 max-w-64 text-muted-foreground">
              Posting it every day, while it still matters, is where the hours go.
            </p>
          </div>
          <p className="text-2xl leading-[1.45] font-medium tracking-tight text-pretty text-muted-foreground sm:text-3xl">
            Posting well on X is more than 280 characters: timing, media and sign-off.{" "}
            <span className="text-foreground">Zilfu keeps it together.</span> Plan on one{" "}
            <FeatureLink href="/features/scheduling" icon={CalendarDays}>
              schedule
            </FeatureLink>{" "}
            and get{" "}
            <FeatureLink href="/features/approvals" icon={Check}>
              approvals
            </FeatureLink>{" "}
            from clients before anything goes out.
          </p>
        </section>

        <section className="pb-24 sm:pb-32">
          <SectionHeading
            title={
              <>
                Plan it, check it, <span className="text-muted-foreground">post it.</span>
              </>
            }
            lead="Four things that used to take four tabs."
          />
          <div className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-2">
            {showcase.map((item) => {
              return (
                <div key={item.title} className="rounded-2xl border p-3">
                  <div
                    className="grid h-72 place-items-center overflow-hidden rounded-xl border bg-muted/15 bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-size-[18px_18px]"
                    aria-hidden
                  >
                    {item.visual}
                  </div>
                  <div className="p-3 pt-5">
                    <h3 className="font-medium">{item.title}</h3>
                    <p className="mt-1.5 text-[15px] leading-6 text-pretty text-muted-foreground">
                      {item.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-10 pb-24 sm:pb-32 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="max-w-64 text-2xl leading-tight font-medium tracking-tight text-balance">
              The small stuff, <span className="text-muted-foreground">sorted.</span>
            </h2>
            <p className="mt-4 max-w-64 text-muted-foreground">
              The small things that make posting every day easier.
            </p>
          </div>
          <ul className="border-t">
            {details.map((detail) => {
              const Icon = detail.icon;

              const title = detail.to ? (
                <Link to={detail.to} className="underline-offset-[6px] hover:underline">
                  {detail.title}
                </Link>
              ) : (
                detail.title
              );

              return (
                <li key={detail.title} className="flex gap-5 border-b py-6 sm:gap-6 sm:py-7">
                  <Icon className="mt-1.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
                  <p className="text-xl leading-snug font-medium tracking-tight text-pretty text-muted-foreground sm:text-2xl">
                    <span className="text-foreground">{title}.</span> {detail.body}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="pb-24 sm:pb-32">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
            X on Zilfu, <span className="text-muted-foreground">answered.</span>
          </h2>
          <div className="mx-auto mt-14 max-w-4xl border-t">
            {faq.map((item, index) => {
              return (
                <details key={item.question} open={index === 0} className="group border-b">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-7 text-xl font-medium tracking-tight text-muted-foreground transition-colors group-open:text-foreground hover:text-foreground sm:text-2xl [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <Plus
                      className="size-5 shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none"
                      aria-hidden
                    />
                  </summary>
                  <p className="-mt-2 max-w-2xl pb-8 text-lg leading-8 text-pretty text-muted-foreground">
                    {item.answer}
                  </p>
                </details>
              );
            })}
          </div>
        </section>
      </main>
      <FinalCta />
    </>
  );
}
