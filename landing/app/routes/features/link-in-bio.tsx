import { Button } from "@zilfu/design/button";
import { cn } from "@zilfu/design/utils";
import {
  ArrowRight,
  Check,
  Contact,
  Droplet,
  Globe,
  GripVertical,
  Link as LinkIcon,
  MousePointer2,
  Palette,
  Play,
  Plus,
  Type,
} from "lucide-react";
import { FaInstagram, FaPinterestP, FaSpotify, FaThreads, FaTiktok } from "react-icons/fa6";
import { FinalCta } from "~/components/final-cta";
import { appUrl } from "~/data/docs";
import { openGraphImage, siteOrigin } from "~/lib/meta";

const pageTitle = "Link in Bio Page Built Into Your Social Media Scheduler | Zilfu";

const description =
  "Turn the one link in your bio into a branded page with links, images, video and music embeds, and icons for the accounts you have connected. Included on every plan.";

const url = `${siteOrigin}/features/link-in-bio`;

const image = openGraphImage("/features/link-in-bio");

const faq = [
  {
    question: "What is a link in bio?",
    answer:
      "Instagram and TikTok give you one tappable link in your profile. A link in bio page makes that one link lead everywhere: a mobile page with all your links, content and social profiles, in your own branding.",
  },
  {
    question: "What URL will my page have?",
    answer:
      "Each workspace gets its own page at app.zilfu.app/u/your-name. You pick the name when you create the page, and copy the address in one click.",
  },
  {
    question: "How is it different from Linktree?",
    answer:
      "Linktree is a separate app with a separate bill. Zilfu's bio page is built into the scheduler you already post from, your connected accounts become its social icons, and every workspace gets its own page.",
  },
  {
    question: "What can I put on the page?",
    answer:
      "Link buttons, headers, text, images with alt text, YouTube, Vimeo, Spotify and SoundCloud embeds that play on the page, and a row of social icons. Drag them into any order, and switch any of them off without deleting it.",
  },
  {
    question: "Can I match it to my brand?",
    answer:
      "Yes. Pick one of five themes (Minimal, Bold, Neon, Soft or Classic), each shown on your own page, or select Surprise me for a made-up one. Then set your background, text and button colours, choose sharp, rounded or pill buttons, and pick from eight fonts.",
  },
  {
    question: "Do my social icons appear automatically?",
    answer:
      "Yes. When you create the page, the accounts connected to your workspace are already there, and a switch turns each one on or off. Add the rest by hand, like Twitch, Discord, GitHub, a website or an email address, and drag them into order.",
  },
  {
    question: "Do I have to save my changes?",
    answer:
      "No. They save on their own, and the page beside the editor shows them as you type. A new page stays private until you select Publish.",
  },
  {
    question: "Can I run pages for several clients or brands?",
    answer:
      "Yes. Every workspace has its own page with its own link, theme and content, right next to that client's calendar.",
  },
  {
    question: "Is it included in my plan?",
    answer: "Yes. Link in bio is on every plan, with nothing extra to pay or unlock.",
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
          { "@type": "ListItem", position: 2, name: "Link in bio", item: url },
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

const photos = {
  avatar: "1771523351104-03d9c2cc347c",
  shelf: "1764072396689-953cc059db86",
  studio: "1721328004336-c19ee38adcd1",
};

const sections = [
  {
    label: "Page",
    items: [
      { icon: LinkIcon, name: "Links", open: true },
      { icon: Contact, name: "Profile" },
    ],
  },
  {
    label: "Look",
    items: [
      { icon: Palette, name: "Theme" },
      { icon: Droplet, name: "Colours" },
      { icon: Type, name: "Font" },
    ],
  },
  { label: "Share", items: [{ icon: Globe, name: "Address" }] },
];

const links = ["Shop the spring line", "Book a pottery class", "Join the newsletter"];

const blocks = [
  {
    icon: LinkIcon,
    tone: "bg-orange-500/20 text-orange-300",
    title: links[0],
    detail: "lumenstudio.co/spring",
  },
  {
    icon: LinkIcon,
    tone: "bg-violet-500/20 text-violet-300",
    title: links[1],
    detail: "lumenstudio.co/classes",
    held: true,
  },
  {
    icon: LinkIcon,
    tone: "bg-sky-500/20 text-sky-300",
    title: links[2],
    detail: "lumenstudio.co/news",
  },
  {
    icon: FaSpotify,
    tone: "bg-rose-500/20 text-rose-300",
    title: "Studio playlist, vol. 4",
    detail: "Embed",
  },
  { photo: photos.shelf, title: "The studio shelf", detail: "Image" },
  {
    icon: LinkIcon,
    tone: "bg-emerald-500/20 text-emerald-300",
    title: "Holiday gift guide",
    detail: "lumenstudio.co/gifts",
    off: true,
  },
];

function BlockRow({ icon: Icon, tone, photo, title, detail, held, off }: (typeof blocks)[number]) {
  return (
    <li
      className={cn(
        "relative flex items-center gap-2.5 border-b px-3 py-2.5 last:border-b-0",
        held && "z-10 -rotate-1 rounded-xl border bg-background shadow-2xl shadow-black/50",
      )}
    >
      <GripVertical className="size-3.5 shrink-0 text-muted-foreground" />
      {photo ? (
        <img
          src={unsplash(photo, 96)}
          alt=""
          loading="lazy"
          className="size-9 shrink-0 rounded-lg object-cover"
        />
      ) : (
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-lg",
            tone,
            off && "opacity-50",
          )}
        >
          {Icon && <Icon className="size-3.5" />}
        </span>
      )}
      <span className={cn("min-w-0 flex-1", off && "opacity-50")}>
        <span className="block truncate text-xs font-medium">{title}</span>
        <span className="block truncate text-[11px] text-muted-foreground">{detail}</span>
      </span>
      <span
        className={cn(
          "flex h-4 w-7 shrink-0 items-center rounded-full p-0.5",
          off ? "bg-muted" : "justify-end bg-primary",
        )}
      >
        <span className="size-3 rounded-full bg-white" />
      </span>
      {held && (
        <MousePointer2 className="absolute -bottom-2 left-3 size-5 fill-foreground text-background drop-shadow-lg" />
      )}
    </li>
  );
}

// In its own colors, to set it apart from the editor.
function Preview() {
  return (
    <div className="h-full bg-[#f3ece3] px-5 pt-8 pb-6 text-center text-[#2b2620]">
      <img
        src={unsplash(photos.avatar, 160)}
        alt=""
        loading="lazy"
        className="mx-auto size-16 rounded-full object-cover ring-4 ring-white/70"
      />
      <p className="mt-3 font-serif text-xl font-semibold">Lumen Studio</p>
      <p className="mt-0.5 text-xs text-[#2b2620]/65">Handmade ceramics from Athens</p>
      <div className="mt-3 flex justify-center gap-3.5 text-[#2b2620]/75">
        <FaInstagram className="size-4" />
        <FaTiktok className="size-4" />
        <FaPinterestP className="size-4" />
        <FaThreads className="size-4" />
      </div>
      <ul className="mt-6 grid gap-2.5">
        {links.map((link) => {
          return (
            <li
              key={link}
              className="rounded-full bg-[#2b2620] px-4 py-3 text-xs font-medium text-[#f3ece3]"
            >
              {link}
            </li>
          );
        })}
      </ul>
      <div className="mt-2.5 flex items-center gap-3 rounded-2xl bg-white/60 p-2 text-left">
        <img
          src={unsplash(photos.studio, 120)}
          alt=""
          loading="lazy"
          className="size-11 rounded-lg object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium">Studio playlist, vol. 4</p>
          <p className="flex items-center gap-1 text-[10px] text-[#2b2620]/60">
            <FaSpotify className="size-2.5" />
            Spotify
          </p>
        </div>
        <span className="grid size-7 place-items-center rounded-full bg-[#2b2620] text-[#f3ece3]">
          <Play className="size-3 fill-current" />
        </span>
      </div>
      <img
        src={unsplash(photos.shelf, 560)}
        alt=""
        loading="lazy"
        className="mt-2.5 aspect-video w-full rounded-2xl object-cover"
      />
    </div>
  );
}

function AppPreview() {
  return (
    <div className="rounded-3xl border bg-muted/20 p-2 sm:p-3" aria-hidden>
      <div className="max-h-[34rem] overflow-hidden rounded-2xl border bg-background mask-b-from-75% text-left sm:max-h-[36rem] md:grid md:grid-cols-[9.5rem_minmax(0,1fr)_17rem]">
        <div className="hidden flex-col gap-5 border-r p-3 pt-5 md:flex">
          {sections.map((section) => {
            return (
              <div key={section.label}>
                <p className="px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  {section.label}
                </p>
                <ul className="mt-1.5 grid gap-0.5">
                  {section.items.map((item) => {
                    const Icon = item.icon;

                    return (
                      <li
                        key={item.name}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-muted-foreground",
                          "open" in item && "bg-muted font-medium text-foreground",
                        )}
                      >
                        <Icon className="size-3.5" />
                        {item.name}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="bg-muted/20 p-4 pt-5 sm:p-5">
          <div className="flex items-center gap-3">
            <p className="text-sm font-medium">Links</p>
            <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Check className="size-3" />
              Saved
            </span>
            <span className="ml-auto flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">
              <Plus className="size-3.5" />
              Add
            </span>
          </div>
          <ul className="mt-4 rounded-xl border bg-background">
            {blocks.map((block) => {
              return <BlockRow key={block.title} {...block} />;
            })}
          </ul>
          <span className="mt-4 flex w-fit max-w-full items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-xs">
            <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
            <span className="truncate">app.zilfu.app/u/lumenstudio</span>
          </span>
        </div>

        <div className="hidden border-l md:block">
          <Preview />
        </div>
      </div>
    </div>
  );
}

const chores: { when: string; now: React.ReactNode; before: string }[] = [
  {
    when: "Your bio link",
    before: "Paying for a separate link-in-bio app.",
    now: "It's built into your scheduler, on every plan.",
  },
  {
    when: "Social icons",
    before: "Adding every profile link by hand, again.",
    now: "Your connected accounts are already there.",
  },
  {
    when: "Your brand",
    before: "A page that looks like everyone else's.",
    now: "Your colours, fonts and buttons.",
  },
  {
    when: "Video & music",
    before: "Sending fans off to another app to listen.",
    now: "It plays right on the page.",
  },
  {
    when: "Seasonal links",
    before: "Deleting links you'll need again in May.",
    now: "Switch a link off, and back on later.",
  },
  {
    when: "Clients",
    before: "One more login for every client.",
    now: "A page for every workspace.",
  },
  {
    when: "Editing",
    before: "Saving, opening the page, going back to fix it.",
    now: "Your page is beside the editor, and changes save on their own.",
  },
];

const cardShapes = ["sm:col-span-2", "sm:row-span-2", "", "", "", "", "sm:col-span-2"];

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
              cardShapes[index],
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
            <LinkIcon className="size-4" aria-hidden />
            Link in bio
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
            One link. <span className="text-muted-foreground">Everything you do.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-pretty text-muted-foreground">
            Turn the one link in your bio into a page with your shop, your latest video, your
            socials and the rest, styled to match your brand. Included on every plan.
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
              One page. <span className="text-muted-foreground">No extra app.</span>
            </h2>
            <p className="mt-4 max-w-64 text-muted-foreground">
              Cross out the bio-link busywork. Keep the page.
            </p>
          </div>
          <ChoreGrid />
        </section>

        <section className="pb-24 sm:pb-32">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
            Before you <span className="text-muted-foreground">claim your link.</span>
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
