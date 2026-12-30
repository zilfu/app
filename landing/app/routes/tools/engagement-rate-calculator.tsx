import { useState } from "react";
import { Board, Choice, Label, TextInput, Tip } from "~/components/tools/kit";
import { ToolPage, toolMeta } from "~/components/tools/tool-page";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { tone: "cobalt" };

const description =
  "Calculate your engagement rate by followers, reach, or impressions, with benchmarks for Instagram, TikTok, X, Facebook, and LinkedIn so you know if your number is good. Free, no signup.";

export function meta() {
  return toolMeta({
    slug: "engagement-rate-calculator",
    title: "Engagement Rate Calculator: Instagram, TikTok, X & More (Free) | Zilfu",
    description,
  });
}

const platforms = [
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "x", label: "X" },
  { value: "facebook", label: "Facebook" },
  { value: "linkedin", label: "LinkedIn" },
] as const;

type Platform = (typeof platforms)[number]["value"];

const modes = [
  { value: "followers", label: "Followers", field: "Followers" },
  { value: "reach", label: "Reach", field: "Reach, unique viewers" },
  { value: "impressions", label: "Impressions", field: "Impressions, total views" },
] as const;

type Mode = (typeof modes)[number]["value"];

// Low, average and good rates by reach.
const benchmarks: Record<Platform, [number, number, number]> = {
  instagram: [1, 3, 6],
  tiktok: [3, 8, 15],
  x: [0.5, 1, 2],
  facebook: [0.5, 1, 2],
  linkedin: [2, 5, 8],
};

// The rates above are by reach, so show the median for followers instead.
const followerMedians: Record<Platform, string> = {
  instagram:
    "Brand median by followers is about 0.36–0.48% (RivalIQ, Socialinsider 2025): clear about 0.5% and you beat the median.",
  tiktok:
    "Brand average by followers is about 3.7% (Socialinsider 2025), TikTok runs far higher than other platforms.",
  x: "Brand average by followers is about 0.12% (Socialinsider 2025).",
  facebook: "Brand average by followers is about 0.15% (Socialinsider 2025).",
  linkedin:
    "LinkedIn by-follower medians are not widely published, track against your own posts over time.",
};

function verdictFor(rate: number, platform: Platform, mode: Mode, name: string) {
  if (mode === "followers") {
    return { title: "Here's the yardstick.", text: followerMedians[platform] };
  }

  if (mode === "impressions") {
    return {
      title: "Compare it with yourself.",
      text: "Rates by impressions run lowest of the three. Track this one against your own posts over time.",
    };
  }

  const [low, average, good] = benchmarks[platform];

  if (rate < low) {
    return {
      title: "Below average.",
      text: `Posts on ${name} usually reach ${low}% or more by reach.`,
    };
  }

  if (rate < average) {
    return {
      title: "About average.",
      text: `A good post on ${name} gets ${average}% or more by reach.`,
    };
  }

  if (rate < good) {
    return {
      title: "That's a good post.",
      text: `Above ${good}% by reach is excellent on ${name}.`,
    };
  }

  return {
    title: "Excellent. Make another one.",
    text: `Above ${good}% by reach is excellent on ${name}.`,
  };
}

function Calculator() {
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [mode, setMode] = useState<Mode>("followers");
  const [values, setValues] = useState({ base: "", likes: "", comments: "", extra: "" });
  const base = parseFloat(values.base);

  const engagements =
    (parseFloat(values.likes) || 0) +
    (parseFloat(values.comments) || 0) +
    (parseFloat(values.extra) || 0);

  const rate = base > 0 && engagements > 0 ? (engagements / base) * 100 : null;

  const { label: name } = platforms.find((item) => {
    return item.value === platform;
  })!;

  const { field } = modes.find((item) => {
    return item.value === mode;
  })!;

  const verdict = rate === null ? null : verdictFor(rate, platform, mode, name);

  const fields = [
    { key: "base", label: field, placeholder: "10000" },
    { key: "likes", label: "Likes", placeholder: "250" },
    { key: "comments", label: "Comments", placeholder: "30" },
    { key: "extra", label: "Saves and shares", hint: "optional", placeholder: "15" },
  ] as const;

  return (
    <Board
      input={
        <div className="grid gap-7">
          <Choice label="Network" options={platforms} value={platform} onChange={setPlatform} />
          <Choice label="Calculate by" options={modes} value={mode} onChange={setMode} />
          <div className="grid gap-5 sm:grid-cols-2">
            {fields.map((item) => {
              return (
                <div key={item.key}>
                  <Label htmlFor={item.key} hint={"hint" in item ? item.hint : undefined}>
                    {item.label}
                  </Label>
                  <TextInput
                    id={item.key}
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder={item.placeholder}
                    value={values[item.key]}
                    onChange={(event) => {
                      setValues({ ...values, [item.key]: event.target.value });
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      }
    >
      <div className="flex min-h-80 flex-col justify-between gap-10" aria-live="polite">
        <p>
          <span className="block text-[5rem] display tabular-nums sm:text-[7.5rem]">
            {rate === null ? "0%" : `${rate >= 100 ? Math.round(rate) : rate.toFixed(2)}%`}
          </span>
          <span className="mt-2 block text-lg text-slate">engagement rate by {mode}</span>
        </p>
        <div className="border-t border-deep/12 pt-6">
          <p className="text-3xl heading">{verdict?.title ?? "Fill in one post."}</p>
          <Tip className="mt-3 text-lg">
            {verdict?.text ??
              "Add up the likes, comments, saves and shares, divide by the people. We do the sum and tell you how it compares."}
          </Tip>
        </div>
      </div>
    </Board>
  );
}

export default function Page() {
  return (
    <ToolPage
      title="Is that a good post?"
      rest="Do the sum in ten seconds."
      lead="Engagement rate calculator for Instagram, TikTok, X, Facebook and LinkedIn. Put in one post's numbers and see its rate by followers, reach or impressions, next to a benchmark."
      pitch={{
        title: "Or never do the sum again.",
        body: "Zilfu works out the rate of every post you publish, in each network's own terms, and refreshes it every four hours. It's on every plan.",
        to: "/features/analytics",
        label: "See the analytics",
      }}
      related={["utm-builder", "character-counter", "social-media-image-sizes"]}
    >
      <Calculator />
    </ToolPage>
  );
}
