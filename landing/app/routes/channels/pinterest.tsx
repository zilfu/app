import { Check } from "lucide-react";
import { ChannelPage } from "~/components/page/channel-page";
import { Stage } from "~/components/page/feature-page";
import { PinterestFeed } from "~/components/page/feeds";
import { Window } from "~/components/page/visuals";
import { Paper } from "~/components/ui/mock";
import { Photo } from "~/components/ui/shot";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { tone: "cobalt" };

const pageTitle = "Pinterest Scheduler: Schedule Image and Video Pins | Zilfu";

const description =
  "Plan a month of Pinterest pins in one sitting. Zilfu posts them to the right board with your title and link, and shows which pins send people to your site.";

const faq = [
  {
    question: "Can I choose which board each pin goes to?",
    answer:
      "Yes. When you connect Pinterest, Zilfu picks up your boards, and you choose the board for every pin.",
  },
  {
    question: "What kinds of pins can I schedule?",
    answer:
      "Image pins and video pins. Each one can have a title of up to 100 characters, a description of up to 500, and a link to your site.",
  },
  {
    question: "How long can a video pin be?",
    answer: "Up to 5 minutes and 1 GB.",
  },
  {
    question: "How do video pins get a cover?",
    answer:
      "Pinterest needs a cover image for every video pin. Add a photo alongside the video and Zilfu uses it as the cover.",
  },
  {
    question: "How many Pinterest accounts can I connect?",
    answer:
      "Pro includes 10 social accounts, Growth 30, Business 100 and Scale 300, across every workspace you own. Give each brand or client its own workspace and switch in one click.",
  },
  {
    question: "Does Zilfu include Pinterest analytics?",
    answer:
      "Yes. Impressions, saves, pin clicks and outbound clicks for every pin, plus followers and monthly views for the account, refreshed every four hours.",
  },
  {
    question: "Is it safe to connect Pinterest?",
    answer:
      "Yes. You connect through Pinterest's official login, so Zilfu never sees your password, and you can remove access from your Pinterest settings at any time.",
  },
  {
    question: "Can I change a pin after scheduling it?",
    answer:
      "Yes. Edit the title, swap the media, change the board or the link, move the time or cancel it, right up until it posts.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/channels/pinterest",
    crumbs: [{ name: "Pinterest", path: "/channels/pinterest" }],
    faq,
  });
}

const boards = [
  ["jars", "Shelf styling", "48 pins"],
  ["wheel", "At the wheel", "112 pins"],
  ["pots", "Before the kiln", "76 pins"],
];

function Boards() {
  return (
    <Stage tone="sky" className="grid place-items-center px-5 py-10 sm:h-[30rem]">
      <div className="grid w-full max-w-lg items-center gap-4 text-left sm:grid-cols-[1fr_1.4fr]">
        <Paper className="overflow-hidden rounded-3xl max-sm:hidden">
          <Photo name="wheel" className="aspect-2/3 w-full" />
        </Paper>
        <Paper className="rounded-3xl p-5">
          <p className="text-xl leading-tight font-semibold tight">Throwing a tall vase</p>
          <p className="mt-1 text-azure">clayandkiln.example/vases</p>
          <ul className="mt-5 grid gap-1">
            {boards.map(([photo, name, count], index) => {
              return (
                <li
                  key={name}
                  className={`flex items-center gap-3 rounded-2xl p-2 ${index === 1 ? "bg-mist" : ""}`}
                >
                  <Photo name={photo} className="size-11 rounded-xl" />
                  <span className="flex-1">
                    <span className="block leading-tight font-medium tight">{name}</span>
                    <span className="text-sm text-slate">{count}</span>
                  </span>
                  {index === 1 && <Check className="mr-1 size-5 text-azure" strokeWidth={2.75} />}
                </li>
              );
            })}
          </ul>
        </Paper>
      </div>
    </Stage>
  );
}

export default function Page() {
  return (
    <ChannelPage
      on="pinterest"
      title={"Schedule a month of Pinterest pins."}
      rest={"On the right boards."}
      lead={
        "A good pin works for months. Give each one its board, its title and its link, plan them in one sitting and see which ones send people to your shop."
      }
      picture={<PinterestFeed />}
      blocks={[
        {
          title: "Picked the board. Added the link. Done.",
          body: "Your boards are there the moment you connect. Every pin gets a board, a title, a description and the page it should send people to.",
          points: ["Image pins and video pins", "Add a photo and it becomes the video's cover"],
          visual: <Boards />,
        },
        {
          title: "Count visits, not hearts.",
          body: "Impressions, saves, pin clicks and outbound clicks for every pin. The last one is the number that pays: people who left Pinterest for your site.",
          link: { label: "Analytics", to: "/features/analytics" },
          visual: <Window name="analytics" tone="azure" />,
        },
        {
          title: "A quiet hour a month.",
          body: "Set your pinning times once and new pins fill the next free one. You make them on a rainy afternoon and they go out one by one.",
          link: {
            label: "How to schedule Pinterest pins",
            to: "/blog/how-to-schedule-pinterest-pins",
          },
          visual: <Window name="slots" tone="navy" />,
        },
      ]}
      limits={[
        ["5 min", "A video pin, up to 1 GB"],
        ["100", "Characters in a title"],
        ["500", "Characters in a description"],
        ["1", "Link to your site on every pin"],
      ]}
      honest={
        "Pinterest wants a cover picture for every video pin. Add a photo next to the video and we use it as the cover."
      }
      faq={faq}
      related={[
        "/features/scheduling",
        "/features/analytics",
        "/features/multiple-accounts",
        "/features/client-links",
      ]}
      final={{
        title: "Pin for an hour.",
        rest: "Get visits for months.",
        lead: "Connect Pinterest and plan the month. Seven days free, no card.",
      }}
    />
  );
}
