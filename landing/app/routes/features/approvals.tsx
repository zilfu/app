import { Button } from "@zilfu/design/button";
import { cn } from "@zilfu/design/utils";
import {
  ArrowRight,
  Check,
  CircleCheck,
  Link as LinkIcon,
  MousePointer2,
  Plus,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa6";
import { FinalCta } from "~/components/final-cta";
import { appUrl } from "~/data/docs";
import { openGraphImage, siteOrigin } from "~/lib/meta";

const pageTitle = "Social Media Approval Workflow for Clients and Teams | Zilfu";

const description =
  "Send clients one link to approve posts or ask for changes, with no account. Approved posts go out at the planned time. Unlimited free reviewers on every plan.";

const url = `${siteOrigin}/features/approvals`;

const image = openGraphImage("/features/approvals");

const faq = [
  {
    question: "Which plans include approvals?",
    answer:
      "Every plan. Pro, Growth, Business and Scale all include the full approval workflow and unlimited reviewers, starting at $19/month.",
  },
  {
    question: "Can clients approve posts without an account?",
    answer:
      "Yes. Send them an approval link: they type their name, see the posts that are waiting and approve them or ask for changes. If you'd rather give them a login, invite them as an Approver. They can also comment, but can't write, publish, connect accounts or change settings.",
  },
  {
    question: "What does a client see with the link?",
    answer:
      "Only the posts of one workspace that are waiting for approval. They never see your team's comments, your other clients or anything that is already out. You can replace the link or turn it off at any time.",
  },
  {
    question: "Do reviewers cost extra?",
    answer:
      "No. Every plan includes unlimited team members, so bringing a client in to review never changes the price.",
  },
  {
    question: "What happens when a post is approved?",
    answer:
      "It's scheduled, or published straight away, exactly as the author planned, and the author gets an email saying it was approved.",
  },
  {
    question: "What does “request changes” do?",
    answer:
      "It sends the post back to draft with a note on what to fix. The author edits it and sends it for review again, and every round is kept on the post.",
  },
  {
    question: "Can the author edit a post while it's pending?",
    answer:
      "Yes. The author can withdraw it from review at any time, keep editing, and send it again. No approver is needed to unlock it.",
  },
  {
    question: "What if one post goes to several accounts?",
    answer:
      "Each account's version is reviewed on its own, so you can approve Instagram now and send LinkedIn back for edits.",
  },
  {
    question: "Do people who can publish have to go through review?",
    answer:
      "No. Anyone with publish rights posts directly. They can still send a single post for review when they want a second pair of eyes.",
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
          { "@type": "ListItem", position: 2, name: "Approvals", item: url },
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
function unsplash(id: string, width: number) {
  return `https://images.unsplash.com/photo-${id}?w=${width}&q=70&auto=format&fit=crop`;
}

const posts = [
  {
    photo: "1764072396689-953cc059db86",
    text: "Handmade in Athens, fired in one kiln",
    when: "Instagram, Thu 9:00",
    open: true,
  },
  {
    photo: "1771523351104-03d9c2cc347c",
    text: "Mixing the glazes for spring",
    when: "Facebook, Fri 12:00",
  },
  {
    photo: "1721328004336-c19ee38adcd1",
    text: "Nine small bowls, one kiln",
    when: "Threads, Sat 10:00",
  },
];

function Decision() {
  return (
    <>
      <span className="flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium md:order-last">
        Ask for changes
      </span>
      <span className="relative flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground">
        <Check className="size-3.5" />
        Approve
        <MousePointer2 className="absolute right-3 -bottom-3 size-5 fill-foreground text-background drop-shadow-lg" />
      </span>
    </>
  );
}

function AppPreview() {
  return (
    <div className="rounded-3xl border bg-muted/20 p-2 sm:p-3" aria-hidden>
      <div className="overflow-hidden rounded-2xl border bg-background text-left">
        <div className="flex justify-center border-b px-4 py-2.5">
          <span className="flex min-w-0 items-center gap-2 rounded-full bg-muted/60 px-4 py-1.5 text-xs text-muted-foreground">
            <LinkIcon className="size-3.5 shrink-0" />
            <span className="truncate">app.zilfu.app/approve/k7Qm2xRt9b</span>
          </span>
        </div>
        <div className="md:grid md:grid-cols-[13rem_minmax(0,1fr)_14rem] lg:grid-cols-[16rem_minmax(0,1fr)_17rem]">
          <div className="hidden p-4 md:block">
            <p className="text-[11px] text-muted-foreground">Lumen Studio</p>
            <p className="text-sm font-medium">Kiln & Co</p>
            <p className="mt-6 text-[11px] text-muted-foreground">3 posts to approve</p>
            <ul className="mt-2 -ml-2 space-y-1">
              {posts.map((post) => {
                return (
                  <li
                    key={post.text}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg p-2",
                      post.open && "bg-muted",
                    )}
                  >
                    <img
                      src={unsplash(post.photo, 96)}
                      alt=""
                      loading="lazy"
                      className="size-9 shrink-0 rounded-md bg-muted object-cover"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium">{post.text}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {post.when}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="bg-muted/30 px-4 py-6 sm:py-10 md:border-x">
            <div className="mx-auto w-full max-w-sm overflow-hidden rounded-xl border bg-background">
              <div className="flex items-center gap-2.5 p-4">
                <span className="grid size-8 place-items-center rounded-full bg-[#ff5a36] text-xs font-semibold text-white">
                  K
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium">kilnandco</p>
                  <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <FaInstagram className="size-3" />
                    Instagram
                  </p>
                </div>
              </div>
              <p className="px-4 pb-4 text-[13px] leading-5">
                <span className="font-medium">Handmade in Athens</span>, fired in one kiln. The
                spring line is here: twelve pieces, no two the same 🌱
              </p>
              <img
                src={unsplash(posts[0].photo, 760)}
                alt=""
                loading="lazy"
                className="aspect-4/3 w-full bg-muted object-cover"
              />
            </div>
          </div>

          <div className="border-t p-4 sm:p-5 md:border-t-0">
            <p className="text-sm font-medium">Thursday, 9:00</p>
            <p className="text-[11px] text-muted-foreground">on Instagram</p>
            <p className="mt-6 text-xs font-medium">Your name</p>
            <p className="mt-2 rounded-lg border px-3 py-2 text-xs">Daniel</p>
            <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-1">
              <Decision />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const chores: { when: string; now: React.ReactNode; before: string }[] = [
  {
    when: "Sign-off",
    before: "Emailing screenshots and waiting for a reply.",
    now: "Send it for review. It waits for a yes.",
  },
  {
    when: "The client",
    before: "Sharing your password so the client can check.",
    now: "Send one link. They approve or ask for changes, with no account.",
  },
  {
    when: "Feedback",
    before: "Digging for notes across three email threads.",
    now: "Notes live on the post.",
  },
  {
    when: "Changes",
    before: "Rebuilding the post after one small edit.",
    now: "Send it back with a note.",
  },
  {
    when: "Timing",
    before: "Rescheduling everything once it's approved.",
    now: "It goes out at the time you planned.",
  },
  {
    when: "Status",
    before: "Writing “any update?” emails.",
    now: "Your team is emailed when it moves.",
  },
  {
    when: "Seats",
    before: "Paying for a seat so a client can click approve.",
    now: "Reviewers are free, unlimited, on every plan.",
  },
];

const shapes = ["sm:col-span-2", "sm:row-span-2", "", "", "", "", "sm:col-span-2"];

const hero = new Set([0, 1, 6]);

function ChoreGrid() {
  return (
    <ul className="grid gap-4 sm:auto-rows-[18rem] sm:grid-cols-2">
      {chores.map((item, index) => {
        return (
          <li
            key={item.when}
            className={cn(
              "flex min-h-64 flex-col rounded-[1.75rem] bg-muted/40 p-7 sm:p-8",
              shapes[index],
            )}
          >
            <p className="text-sm font-semibold text-primary">{item.when}</p>
            <p
              className={cn(
                "mt-3 max-w-md font-semibold tracking-tight text-balance text-muted-foreground/60 line-through decoration-primary/80 decoration-2",
                hero.has(index) ? "text-2xl/[1.2] sm:text-[1.75rem]/[1.15]" : "text-xl/[1.25]",
              )}
            >
              {item.before}
            </p>
            <p
              className={cn(
                "mt-auto max-w-md pt-8 font-semibold tracking-tight text-balance",
                hero.has(index) ? "text-[1.75rem]/[1.15] sm:text-[2rem]/[1.1]" : "text-2xl/[1.2]",
              )}
            >
              {item.now}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Ctas() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button asChild size="lg" className="px-4">
        <a href={appUrl("/signup")}>
          Get started
          <ArrowRight aria-hidden />
        </a>
      </Button>
      <Button asChild size="lg" variant="outline" className="px-4">
        <a href="/pricing">See pricing</a>
      </Button>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <main id="main-content" className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <section className="pt-16 text-center sm:pt-24">
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <CircleCheck className="size-4" aria-hidden />
            Approvals
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
            Get the yes. <span className="text-muted-foreground">Skip the email chain.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-pretty text-muted-foreground">
            Send your client one link. They approve posts or ask for changes, with no account, and
            approved posts go out at the time you planned.
          </p>
          <div className="mt-10">
            <Ctas />
          </div>
          <div className="mt-16 sm:mt-20">
            <AppPreview />
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-10 py-24 sm:py-32 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="max-w-64 text-2xl leading-tight font-medium tracking-tight text-balance">
              Fewer emails. <span className="text-muted-foreground">Faster yes.</span>
            </h2>
            <p className="mt-4 max-w-64 text-muted-foreground">
              Cross out the back-and-forth. Keep the sign-off.
            </p>
          </div>
          <ChoreGrid />
        </section>

        <section className="pb-24 sm:pb-32">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
            Before you <span className="text-muted-foreground">send the link.</span>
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
