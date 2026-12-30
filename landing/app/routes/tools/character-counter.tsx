import { cn } from "@zilfu/design/utils";
import { useState } from "react";
import {
  Board,
  Counts,
  Label,
  TextArea,
  Tip,
  toneBar,
  toneText,
  type Tone,
} from "~/components/tools/kit";
import { ToolPage, toolMeta } from "~/components/tools/tool-page";
import { NetworkIcon } from "~/components/ui/network-icon";
import { network, type NetworkKey } from "~/data/networks";
import type { PageHandle } from "~/layouts/app-layout";
import { graphemeLength, xLength } from "~/lib/post-length";

export const handle: PageHandle = { tone: "azure" };

const description =
  "Count characters for every social network at once. Live limits for X (280), Instagram (2,200), LinkedIn (3,000), TikTok (4,000), Threads (500), Bluesky (300), and more: updated for 2026. Free, no signup.";

export function meta() {
  return toolMeta({
    slug: "character-counter",
    title: "Free Social Media Character Counter: X, Instagram, LinkedIn, TikTok | Zilfu",
    description,
  });
}

const limits: { on: NetworkKey; limit: number; note?: string }[] = [
  { on: "x", limit: 280 },
  { on: "bluesky", limit: 300 },
  { on: "threads", limit: 500 },
  { on: "pinterest", limit: 500, note: "description" },
  { on: "instagram", limit: 2200 },
  { on: "linkedin", limit: 3000 },
  { on: "tiktok", limit: 4000 },
  { on: "youtube", limit: 5000, note: "description" },
  { on: "facebook", limit: 63206 },
];

function Counter() {
  const [text, setText] = useState("");
  const chars = Array.from(text).length;

  return (
    <Board
      input={
        <>
          <Label htmlFor="post">Your post</Label>
          <TextArea
            id="post"
            className="min-h-72"
            placeholder="Type or paste it here"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
          <Counts
            items={[
              [chars, "characters"],
              [(text.trim().match(/\S+/g) ?? []).length, "words"],
              [Array.from(text.replace(/\s/g, "")).length, "without spaces"],
            ]}
          />
        </>
      }
    >
      <ul className="grid gap-5">
        {limits.map(({ on, limit, note }) => {
          const used = on === "x" ? xLength(text) : on === "bluesky" ? graphemeLength(text) : chars;
          const tone: Tone = used > limit ? "over" : used > limit * 0.9 ? "warn" : "ok";

          return (
            <li key={on}>
              <p className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2.5 text-lg font-medium tight">
                  <NetworkIcon name={on} className="size-5" />
                  {network(on).name}
                  {note && <span className="text-base font-normal text-slate">{note}</span>}
                </span>
                <span className={cn("tabular-nums", toneText[tone])}>
                  {used.toLocaleString("en-US")} / {limit.toLocaleString("en-US")}
                </span>
              </p>
              <span className="mt-2 block h-2.5 overflow-hidden rounded-full bg-white">
                <span
                  className={cn("block h-full rounded-full transition-[width]", toneBar[tone])}
                  style={{ width: `${Math.min(100, (used / limit) * 100)}%` }}
                />
              </span>
            </li>
          );
        })}
      </ul>
      <Tip>
        X counts a link as 23 characters and most emoji as 2. Bluesky counts any emoji as 1. We
        count the same way, so the rows can differ.
      </Tip>
    </Board>
  );
}

export default function Page() {
  return (
    <ToolPage
      title="Too long for X?"
      rest="Find out before you post."
      lead="Social media character counter. Paste your post once and see where it fits: X, Instagram, LinkedIn, TikTok, Threads, Facebook, Pinterest, YouTube and Bluesky, with the 2026 limits."
      pitch={{
        title: "Zilfu counts while you write.",
        body: "The composer checks the limit of every network you ticked and lets you shorten one version without touching the rest. Then it posts them.",
        to: "/features/scheduling",
        label: "See the composer",
      }}
      related={["thread-splitter", "hashtag-counter", "instagram-line-break-generator"]}
    >
      <Counter />
    </ToolPage>
  );
}
