import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Note, Paper } from "~/components/ui/mock";
import { Phone } from "~/components/ui/shot";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "dusk" };

const pageTitle = "Link in Bio Page Built Into Your Social Media Scheduler | Zilfu";

const description =
  "Turn the one link in your bio into a branded page with links, images, video and music embeds, and icons for the accounts you have connected. Included on every plan.";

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
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/link-in-bio",
    crumbs: [{ name: "Link in bio", path: "/features/link-in-bio" }],
    faq,
  });
}

const taps = ["Buy the winter blend", "Book a Saturday cupping", "See this week's menu"];

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="You get one link."
          rest="Make it do everything."
          lead="Your shop, your booking page, your latest video and your socials, on one page in your brand. It comes with your scheduler, so there's no second app and no second bill."
        >
          <Stage hour="dusk" className="h-[34rem] sm:h-[42rem]">
            <Phone
              name="bio"
              alt=""
              eager
              className="absolute top-10 left-1/2 w-64 -translate-x-1/2 text-left sm:top-14 sm:w-80"
            />
            <div className="absolute inset-y-0 left-[7%] hidden w-64 content-center gap-3 text-left lg:grid">
              {taps.map((tap) => {
                return (
                  <Paper key={tap} className="px-5 py-4 text-lg font-medium tight">
                    {tap}
                  </Paper>
                );
              })}
            </div>
            <Note className="absolute right-[7%] bottom-[30%] hidden lg:flex">
              app.zilfu.app/u/juniper
            </Note>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "Live in the time it takes to order.",
          body: "Your connected accounts are already there as icons. Add links, text, pictures, YouTube, Spotify. Drag them into order and see the page change next to you as you type.",
          points: [
            "Five themes, your colors, your font",
            "Video and music play right on the page",
            "Changes save on their own",
          ],
          visual: <Window name="bio" hour="day" />,
        },
        {
          title: "Turn the Christmas link off. Keep it for next year.",
          body: "Every item has a switch, so a seasonal offer comes down without being deleted. Each workspace has its own page, which means each client does too.",
          visual: (
            <Stage
              hour="noon"
              className="grid h-80 grid-cols-1 place-items-center p-6 sm:h-[26rem]"
            >
              <div className="grid w-full max-w-md gap-3 text-left">
                {[
                  ["Buy the winter blend", true],
                  ["Book a Saturday cupping", true],
                  ["Christmas gift boxes", false],
                ].map(([label, on]) => {
                  return (
                    <Paper
                      key={String(label)}
                      className="flex items-center justify-between px-5 py-4.5 text-lg font-medium tight"
                    >
                      <span className={on ? "" : "text-slate line-through"}>{label}</span>
                      <span
                        className={`flex h-7 w-12 rounded-full p-1 ${on ? "justify-end bg-azure" : "bg-line"}`}
                      >
                        <span className="size-5 rounded-full bg-white shadow-sm" />
                      </span>
                    </Paper>
                  );
                })}
              </div>
            </Stage>
          ),
        },
      ]}
      swaps={{
        title: "One app fewer.",
        rest: "One bill fewer.",
        rows: [
          ["Paying for a separate link-in-bio app.", "Built into your scheduler, on every plan."],
          [
            "Adding every profile link by hand, again.",
            "Your connected accounts are already there.",
          ],
          ["A page that looks like everyone else's.", "Your colors, fonts and buttons."],
          ["Sending fans to another app to listen.", "It plays right on the page."],
          ["Deleting links you'll need again in May.", "Switch a link off, and back on later."],
          ["One more login for every client.", "A page for every workspace."],
        ],
      }}
      faq={faq}
      faqTitle="Before you claim your link."
      related={[
        "/features/scheduling",
        "/features/first-comment",
        "/features/multiple-accounts",
        "/features/analytics",
      ]}
      final={{
        title: "They're tapping your link anyway.",
        rest: "",
        lead: "Give them somewhere worth landing. Seven days free, no card.",
      }}
    />
  );
}
