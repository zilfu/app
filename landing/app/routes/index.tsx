import { Check, X } from "lucide-react";
import { Link } from "react-router";
import { FinalCta } from "~/components/final-cta";
import { Audiences } from "~/components/home/audiences";
import { Bill } from "~/components/home/bill";
import { ButtonLink, TrialButton } from "~/components/ui/button";
import { FeatureCard, MoreLink } from "~/components/ui/card";
import { Faq } from "~/components/ui/faq";
import { Bubble, Note, Paper, PostRow } from "~/components/ui/mock";
import { NetworkIcon } from "~/components/ui/network-icon";
import { PlanCards } from "~/components/ui/plan-cards";
import { Heading, Panel, Section } from "~/components/ui/section";
import { Phone, Photo, Shot } from "~/components/ui/shot";
import { Sky } from "~/components/ui/sky";
import { networks } from "~/data/networks";
import { money, plans } from "~/data/plans";
import type { PageHandle } from "~/layouts/app-layout";
import { repositoryUrl } from "~/lib/meta";
import { pageMeta, softwareSchema } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "noon" };

const faq = [
  {
    question: "Do you charge per teammate or per seat?",
    answer:
      "No. Every plan includes unlimited teammates and workspaces. Add a freelancer for a week or bring a client in to review without changing the price.",
  },
  {
    question: "What happens after the 7 free days?",
    answer:
      "The trial runs once, on the Pro plan, with every feature. We don't ask for a card, so nothing is charged when it ends. Add a card to keep going at $19 a month. If you don't, your accounts pause.",
  },
  {
    question: "Can I connect more than one account per network?",
    answer:
      "Yes. Connect as many accounts per network as your plan allows, such as two Instagram profiles and three Facebook Pages, and publish to any combination at once. No second subscription, no separate logins.",
  },
  {
    question: "How do approvals work?",
    answer:
      "Send a post for approval instead of straight to the queue. A manager approves it in Zilfu, or a client does from a link, without an account. They can also send it back with a note. Nothing goes out until someone says yes.",
  },
  {
    question: "Which networks can I publish to?",
    answer:
      "Instagram, TikTok, YouTube, Facebook, LinkedIn, Pinterest, Threads and X, each with its own settings, like TikTok privacy controls and Pinterest board selection.",
  },
  {
    question: "How much does Zilfu cost?",
    answer:
      "Plans start at $19/month. Every plan includes unlimited posts, teammates and workspaces. Choose Pro for 10 accounts, Growth for 30, Business for 100 or Scale for 300.",
  },
  {
    question: "Is Zilfu open source?",
    answer:
      "Yes. The code is public on GitHub under the AGPL-3.0 license. You can read it, change it and run it on your own server. If you offer a changed version to other people as a service, you must share your changes under the same license.",
  },
];

export function meta() {
  return pageMeta({
    title: "Open-Source Social Media Scheduler: 10 Accounts for $19 | Zilfu",
    description:
      "Open-source scheduler for Instagram, TikTok, LinkedIn and five more networks, with client approvals and analytics. Unlimited posts and teammates. From $19/month.",
    path: "/",
    faq,
    schema: [softwareSchema],
  });
}

function Hero() {
  return (
    <section className="relative isolate overflow-hidden px-4 pt-16 text-center sm:pt-24">
      <h1 className="mx-auto max-w-[70rem] animate-rise text-[2.75rem] display sm:text-7xl lg:text-[5.1rem] xl:text-[5.4rem]">
        Ten accounts. Your whole team.
        <span className="block text-haze">$19 a month.</span>
      </h1>
      <p className="mx-auto mt-6 max-w-[43rem] animate-rise text-lg leading-relaxed text-pretty text-slate [animation-delay:80ms] sm:mt-8 sm:text-xl sm:leading-relaxed">
        Plan, approve and publish to Instagram, TikTok, LinkedIn, YouTube and four more from one
        calendar. No seat fees. No per-channel bill. No post limits.
      </p>
      <div className="mt-8 flex animate-rise flex-wrap justify-center gap-3 [animation-delay:160ms] sm:mt-10">
        <TrialButton size="lg" />
        <ButtonLink href="#bill" look="sky" size="lg">
          See what you'd save
        </ButtonLink>
      </div>
      <p className="mt-4 animate-rise text-slate [animation-delay:200ms]">
        No card. Nothing to cancel.
      </p>

      <div className="relative mx-auto mt-14 max-w-[70rem] animate-rise [animation-delay:260ms] sm:mt-16">
        <div
          className="absolute top-[-9%] left-1/2 -z-10 aspect-square w-[112%] -translate-x-1/2 rounded-full bg-linear-to-b from-[#b9d9fa] via-[#dcecfd] to-white to-60%"
          aria-hidden
        />
        <div className="relative h-[27rem] overflow-hidden mask-b-from-70% px-1 pt-10 sm:h-[34rem] sm:px-10 sm:pt-16 lg:h-[43rem]">
          <Shot
            name="calendar"
            alt="The Zilfu calendar for January with posts for Instagram, TikTok, Facebook, LinkedIn, Threads, Pinterest, X and YouTube"
            eager
            className="max-sm:w-[44rem] max-sm:max-w-none"
          />
          <Phone
            name="approve"
            alt="The page a client opens on a phone to approve a post, with a photo of a coffee and the buttons Ask for changes and Approve"
            eager
            className="absolute top-20 right-2 w-48 text-left sm:top-36 sm:right-4 sm:w-60 lg:top-40 lg:w-72"
          />
        </div>
      </div>
    </section>
  );
}

function NetworkStrip() {
  return (
    <ul
      aria-label="Networks you can publish to"
      className="mx-auto flex max-w-[72rem] flex-wrap justify-center gap-x-7 gap-y-1 px-5 pt-4 pb-6"
    >
      {networks.map((item) => {
        return (
          <li key={item.key}>
            <Link
              to={item.to}
              className="flex min-h-11 items-center gap-2.5 text-lg font-medium tight transition-colors hover:text-azure"
            >
              <NetworkIcon name={item.key} className="size-5" />
              {item.name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Included() {
  return (
    <Section>
      <Heading
        title="Every feature is on the $19 plan."
        rest="Bigger plans hold more accounts. That's the whole difference."
      />
      <div className="mt-10 grid gap-3 sm:mt-14 lg:grid-cols-6">
        <FeatureCard
          hour="day"
          className="lg:col-span-4"
          title="A month of posts you can see at once"
          body="Write it once, tick the accounts, pick the day. Drag it when plans change. Slots you set once fill up on their own."
          to="/features/scheduling"
          more="Scheduling"
          visualClassName="min-h-80"
          visual={
            <Shot
              name="calendar-grid"
              alt=""
              className="absolute top-2 left-6 w-[56rem] max-w-none sm:left-8"
            />
          }
        />
        <FeatureCard
          className="lg:col-span-2"
          title="Numbers that settle the argument"
          body="Views, saves and followers for every post, refreshed every 4 hours. Clients get a report with your logo on it."
          to="/features/analytics"
          more="Analytics"
          visualClassName="min-h-72"
          visual={
            <Shot name="report" alt="" className="absolute top-2 left-6 w-[30rem] max-w-none" />
          }
        />
        <FeatureCard
          className="lg:col-span-2"
          title="Every comment, one inbox"
          body="Instagram, Facebook and Threads comments in one list. Answer the buyers first."
          to="/features/inbox"
          more="Social inbox"
          visual={
            <div className="grid gap-2 px-6 pb-8 sm:px-8">
              <Bubble from="them" className="shadow-float">
                Do you ship the winter blend? Asking for my whole office
              </Bubble>
              <Bubble from="you">We do! Orders before noon leave the same day.</Bubble>
              <Bubble from="them" className="shadow-float">
                Perfect. Two bags, whole bean please.
              </Bubble>
            </div>
          }
        />
        <FeatureCard
          className="lg:col-span-2"
          title="Hashtags out of the caption"
          body="Write the first comment with the post. It goes up by itself on Instagram, Facebook, LinkedIn and Threads."
          to="/features/first-comment"
          more="First comment"
          visual={
            <div className="px-6 pb-8 sm:px-8">
              <Paper className="overflow-hidden">
                <Photo name="yellow" className="h-32 w-full" />
                <div className="grid gap-2 p-4 text-[0.9375rem] leading-snug">
                  <p>
                    <b className="font-semibold">junipercoffee</b> Tote bags are here. They carry
                    exactly nine lemons.
                  </p>
                  <p className="border-t border-line pt-2">
                    <b className="font-semibold">junipercoffee</b>{" "}
                    <span className="text-azure">#coffeeshop #totebag #milano</span>
                  </p>
                </div>
              </Paper>
            </div>
          }
        />
        <FeatureCard
          className="lg:col-span-2"
          title="A page behind your one link"
          body="Links, pictures and embeds in five themes. One less subscription to pay."
          to="/features/link-in-bio"
          more="Link in bio"
          visualClassName="min-h-72"
          visual={
            <Phone name="bio" alt="" className="absolute top-1 left-1/2 w-60 -translate-x-1/2" />
          }
        />
      </div>
    </Section>
  );
}

const chase = [
  ["Monday", "You email the client their posts."],
  ["Thursday", "Still no answer."],
  ["Friday", "Nothing goes out."],
];

function ApprovalStory() {
  return (
    <Section>
      <Panel className="grid grid-cols-1 items-center text-white lg:grid-cols-[1.1fr_1fr]">
        <Sky hour="dawn" className="-z-10" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-deep/85 via-deep/60 to-deep/10 max-lg:bg-linear-to-b" />
        <div className="p-7 sm:p-14">
          <h2 className="text-[2rem] heading sm:text-[3.1rem]">
            Get posts approved without the email chase.
          </h2>
          <ul className="mt-8 max-w-md border-t border-white/25">
            {chase.map(([day, line]) => {
              return (
                <li key={day} className="flex gap-4 border-b border-white/25 py-3.5 text-lg">
                  <span className="w-24 shrink-0 font-semibold tight">{day}</span>
                  <span className="text-white/90">{line}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-8 max-w-md text-lg leading-relaxed text-pretty text-white/95">
            Send one link instead. Your client opens it on a phone, sees each post as it will look,
            and taps Approve. No account. No password. Approved posts go out in their slot, the rest
            wait.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <TrialButton look="white" />
            <MoreLink to="/features/approvals" className="text-white">
              How approvals work
            </MoreLink>
          </div>
        </div>
        <div
          className="relative flex h-[27rem] justify-center self-end overflow-hidden lg:h-[38rem]"
          aria-hidden
        >
          <Phone
            name="approve"
            alt=""
            className="absolute top-6 h-fit w-72 text-ink sm:w-80 lg:top-16"
          />
          <Note className="absolute bottom-24 left-6 max-sm:left-3 sm:bottom-32 lg:-left-2">
            Approved. Out Thursday, 9:00
          </Note>
        </div>
      </Panel>
    </Section>
  );
}

function Assistant() {
  return (
    <Section>
      <Panel className="grid grid-cols-1 items-center gap-4 text-white lg:grid-cols-2">
        <Sky hour="night" drift className="-z-10" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#050a1c]/75 to-[#050a1c]/20" />
        <div className="p-7 sm:p-14">
          <h2 className="text-[2rem] heading sm:text-[3.1rem]">
            Tell Claude: “Plan next week's posts.”
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-pretty text-white/90">
            Zilfu puts them on your calendar. You read them, change what you don't like and let the
            rest go out. Works with ChatGPT, Cursor, Codex and your own scripts too, on every plan.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <ButtonLink href="/features/ai-assistant" look="white">
              See it plan a week
            </ButtonLink>
            <MoreLink to="/features/api" className="text-white">
              API and webhooks
            </MoreLink>
          </div>
        </div>
        <div className="grid gap-3 p-5 pt-0 sm:p-14 lg:pl-0" aria-hidden>
          <Bubble from="you" className="shadow-float">
            Plan next week's posts for Juniper Coffee and save them as drafts.
          </Bubble>
          <Bubble from="them" className="shadow-float">
            Done. Three drafts are on your calendar. The Thursday one needs your prices.
          </Bubble>
          <div className="grid gap-2">
            <PostRow
              photo="espresso"
              text="Kenya lands Tuesday"
              time="Tue 8:30"
              on={["instagram", "threads"]}
            />
            <PostRow
              photo="shot"
              text="Grinder, up close"
              time="Wed 9:00"
              on={["tiktok", "youtube"]}
            />
            <PostRow
              photo="two"
              text="Our supplier list"
              time="Thu 12:15"
              on={["linkedin"]}
              state="waiting"
            />
          </div>
        </div>
      </Panel>
    </Section>
  );
}

function Proof() {
  return (
    <Section>
      <div className="grid gap-3 lg:grid-cols-[1.7fr_1fr]">
        <figure className="flex flex-col justify-between rounded-3xl bg-mist p-7 sm:p-12">
          <blockquote className="text-[1.45rem] leading-snug font-medium tracking-[-0.022em] text-pretty sm:text-[2rem]">
            “Huge shoutout to Renny for building Zilfu. I initially started using it for content
            management and scheduling, but ended up using it to power{" "}
            <span className="text-azure">this entire bio page too</span>. It's honestly one of those
            indie products that deserves way more attention.”
          </blockquote>
          <figcaption className="mt-10 flex items-center gap-3.5">
            <img
              src="/images/home/avatar-vamsi.webp"
              alt=""
              width={96}
              height={96}
              loading="lazy"
              className="size-12 rounded-full"
            />
            <span className="leading-snug">
              <span className="block font-semibold">Vamsi Krishna</span>
              <a
                href="https://www.threads.com/@guyrandomcreates/post/DZkU8thGnTj"
                target="_blank"
                rel="noopener"
                className="text-slate hover:text-azure"
              >
                @guyrandomcreates on Threads
              </a>
            </span>
          </figcaption>
        </figure>
        <div className="grid gap-3">
          <div className="flex flex-col justify-between gap-8 rounded-3xl bg-ink p-7 text-white sm:p-8">
            <h2 className="text-2xl heading sm:text-[1.75rem]">Don't trust us. Read the code.</h2>
            <div>
              <p className="leading-relaxed text-pretty text-white/80">
                All of Zilfu is open source. See how it handles your accounts, run it on your own
                server, or fix what bugs you.
              </p>
              <p className="mt-3 flex flex-wrap gap-x-5 font-medium text-air">
                <a
                  href={repositoryUrl}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex min-h-11 items-center hover:text-white"
                >
                  GitHub
                </a>
                <a
                  href={`${repositoryUrl}/blob/main/LICENSE`}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex min-h-11 items-center hover:text-white"
                >
                  AGPL-3.0 license
                </a>
              </p>
            </div>
          </div>
          <a
            href="https://www.uneed.best/tool/zilfu"
            target="_blank"
            rel="noopener"
            className="rounded-3xl bg-air p-7 text-deep transition-colors hover:bg-[#abd0f6] sm:p-8"
          >
            <span className="block text-2xl heading sm:text-[1.75rem]">Daily winner on Uneed</span>
            <span className="mt-2 block text-deep/80">
              Voted by the people who launch products.
            </span>
          </a>
        </div>
      </div>
    </Section>
  );
}

const against = [
  "You run two or three channels alone. Buffer's free plan may be all you need.",
  "You need Bluesky, Mastodon or Google Business. We don't publish there yet.",
  "You answer private messages all day. Our inbox does comments, not DMs.",
];

const inFavor = [
  "You run four accounts or more, and the bill keeps climbing.",
  "More than one person writes, checks or approves.",
  "Someone has to say yes before a post goes out.",
];

function Honest() {
  return (
    <Section>
      <Heading title="When not to buy Zilfu." rest="Better you hear it from us." />
      <div className="mt-10 grid gap-3 sm:mt-14 md:grid-cols-2">
        <div className="rounded-3xl bg-mist p-7 sm:p-10">
          <h3 className="text-xl font-semibold tight">Keep your money if</h3>
          <ul className="mt-6 grid gap-5 text-lg leading-snug text-pretty">
            {against.map((line) => {
              return (
                <li key={line} className="flex gap-4">
                  <X className="mt-0.5 size-5 shrink-0 text-haze" strokeWidth={2.75} aria-hidden />
                  <span className="text-slate">{line}</span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="rounded-3xl bg-air p-7 text-deep sm:p-10">
          <h3 className="text-xl font-semibold tight">Start today if</h3>
          <ul className="mt-6 grid gap-5 text-lg leading-snug font-medium tight text-pretty">
            {inFavor.map((line) => {
              return (
                <li key={line} className="flex gap-4">
                  <Check
                    className="mt-0.5 size-5 shrink-0 text-azure"
                    strokeWidth={3}
                    aria-hidden
                  />
                  {line}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Section>
  );
}

export default function Page() {
  return (
    <>
      <main id="main-content">
        <Hero />
        <NetworkStrip />

        <Section id="bill">
          <Heading
            title="Your scheduler charges you for growing."
            rest="Hire someone, pay more. Win a client, pay more."
          />
          <div className="mt-10 sm:mt-14">
            <Bill />
          </div>
          <p className="mt-4 px-2 text-sm leading-relaxed text-pretty text-slate">
            Public prices from December 2026, per month at the yearly rate. Zilfu's price is month
            to month. The full comparisons, with sources:{" "}
            <Link to="/vs/hootsuite" className="font-medium text-ink underline underline-offset-4">
              Hootsuite
            </Link>
            ,{" "}
            <Link to="/vs/buffer" className="font-medium text-ink underline underline-offset-4">
              Buffer
            </Link>{" "}
            and{" "}
            <Link to="/vs" className="font-medium text-ink underline underline-offset-4">
              15 more
            </Link>
            .
          </p>
        </Section>

        <Included />
        <ApprovalStory />
        <Assistant />

        <Section>
          <Heading
            title="Built for people with something better to do."
            rest="Which one are you?"
          />
          <div className="mt-10 sm:mt-14">
            <Audiences />
          </div>
        </Section>

        <Proof />
        <Honest />

        <Section>
          <Heading title="Pay for accounts." rest="Never for people." center />
          <div className="mt-10 rounded-3xl bg-mist p-3 sm:mt-14 sm:rounded-4xl sm:p-4">
            <PlanCards
              plans={plans.map((plan) => {
                return {
                  key: plan.key,
                  name: plan.name,
                  accounts: plan.limit,
                  price: money(plan.price),
                  trial: plan.key === "pro",
                };
              })}
            />
          </div>
          <p className="mt-6 text-center text-slate">
            Monthly, in US dollars. Cancel any time.{" "}
            <a
              href="/pricing"
              className="font-medium text-azure underline-offset-4 hover:underline"
            >
              Everything that's included
            </a>
          </p>
        </Section>

        <Faq items={faq} />
      </main>
      <FinalCta />
    </>
  );
}
