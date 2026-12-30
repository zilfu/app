import { cn } from "@zilfu/design/utils";
import { Check } from "lucide-react";
import { useState } from "react";
import { MoreLink } from "~/components/ui/card";
import { Gradient } from "~/components/ui/gradient";
import { Note, PostRow } from "~/components/ui/mock";
import { Photo, Shot } from "~/components/ui/shot";

const audiences = [
  {
    key: "business",
    tab: "Businesses",
    title: "Post all week. Sit down once.",
    body: "The shop gets busy and posting is the first thing to stop. Write the week on Monday morning. It goes out while you serve customers.",
    points: [
      "Every location and brand in one login",
      "Staff help without your password",
      "The owner signs off from a phone",
    ],
    to: "/for/business",
    more: "Zilfu for businesses",
  },
  {
    key: "agency",
    tab: "Agencies",
    title: "Take on client eleven. Pay nobody extra.",
    body: "A workspace for every client, with only their accounts in it. Clients approve from a link and connect their own logins. You never pay for a head.",
    points: [
      "Unlimited workspaces and reviewers",
      "Reports with your logo, not ours",
      "100 accounts for $79 a month",
    ],
    to: "/for/agencies",
    more: "Zilfu for agencies",
  },
  {
    key: "creator",
    tab: "Creators",
    title: "Make the thing. Skip the admin.",
    body: "One video, five networks, five captions that fit. The hashtags land in the first comment and the link in your bio stays up to date.",
    points: [
      "Edit each caption per network",
      "A link in bio page, included",
      "Numbers for every post, every 4 hours",
    ],
    to: "/features/scheduling",
    more: "See the calendar",
  },
] as const;

type AudienceKey = (typeof audiences)[number]["key"];

function Picture({ name }: { name: AudienceKey }) {
  if (name === "agency") {
    return (
      <>
        <Gradient tone="cobalt" />
        <Shot
          name="team"
          alt=""
          className="absolute top-10 left-10 w-[42rem] max-w-none sm:top-14 sm:left-16"
        />
      </>
    );
  }

  const shop = name === "business";

  return (
    <>
      <Photo name={shop ? "cafe" : "hands"} className="absolute inset-0 size-full" />
      <div className="absolute inset-0 bg-linear-to-t from-black/55 to-transparent" />
      <div className="absolute inset-x-5 bottom-5 grid gap-2.5 sm:inset-x-8 sm:bottom-8 sm:max-w-sm">
        {shop ? (
          <>
            <PostRow
              photo="espresso"
              text="New beans are in"
              time="Mon 8:30"
              on={["instagram", "facebook"]}
              state="posted"
            />
            <PostRow
              photo="tulip"
              text="How we steam oat milk"
              time="Tue 9:00"
              on={["tiktok", "youtube"]}
              state="approved"
            />
            <PostRow
              photo="glasses"
              text="Saturday cupping, 11am"
              time="Sat 10:00"
              on={["facebook", "instagram"]}
              state="approved"
            />
          </>
        ) : (
          <>
            <PostRow
              photo="wheel"
              text="Forty seconds, one vase"
              time="Thu 18:00"
              on={["tiktok", "instagram", "youtube", "threads", "x"]}
              state="approved"
            />
            <Note>First comment ready: #pottery #handmade</Note>
          </>
        )}
      </div>
    </>
  );
}

export function Audiences() {
  const [shown, setShown] = useState<AudienceKey>("business");

  const audience = audiences.find((item) => {
    return item.key === shown;
  })!;

  return (
    <div className="grid grid-cols-1 gap-3 rounded-3xl bg-mist p-3 sm:rounded-4xl lg:grid-cols-[1fr_1.25fr]">
      <div className="flex flex-col p-4 sm:p-8">
        <div
          role="tablist"
          aria-label="Who Zilfu is for"
          className="flex w-fit max-w-full gap-1 rounded-full bg-white p-1 shadow-float"
        >
          {audiences.map((item, index) => {
            const selected = item.key === shown;

            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                id={`audience-${item.key}`}
                aria-selected={selected}
                aria-controls="audience-panel"
                tabIndex={selected ? 0 : -1}
                className={cn(
                  "h-11 cursor-pointer rounded-full px-3 text-[0.9375rem] font-medium tight transition-colors sm:px-5",
                  selected ? "bg-ink text-white" : "hover:bg-mist",
                )}
                onClick={() => {
                  setShown(item.key);
                }}
                onKeyDown={(event) => {
                  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];

                  if (step) {
                    const next = audiences.at((index + step) % audiences.length)!;

                    setShown(next.key);
                    document.getElementById(`audience-${next.key}`)?.focus();
                  }
                }}
              >
                {item.tab}
              </button>
            );
          })}
        </div>
        <div
          id="audience-panel"
          role="tabpanel"
          aria-labelledby={`audience-${shown}`}
          className="mt-10 flex grow flex-col lg:mt-16"
        >
          <h3 className="text-[1.9rem] heading sm:text-[2.6rem]">{audience.title}</h3>
          <p className="mt-4 text-lg leading-relaxed text-pretty text-slate">{audience.body}</p>
          <ul className="mt-6 grid gap-3">
            {audience.points.map((point) => {
              return (
                <li key={point} className="flex gap-3 font-medium tight">
                  <Check
                    className="mt-0.5 size-5 shrink-0 text-azure"
                    strokeWidth={2.75}
                    aria-hidden
                  />
                  {point}
                </li>
              );
            })}
          </ul>
          <MoreLink to={audience.to} className="mt-auto pt-6">
            {audience.more}
          </MoreLink>
        </div>
      </div>
      <div
        className="relative min-h-[26rem] overflow-hidden rounded-2xl sm:rounded-3xl lg:min-h-[36rem]"
        aria-hidden
      >
        <Picture name={shown} />
      </div>
    </div>
  );
}
