import { cn } from "@zilfu/design/utils";
import { useState } from "react";
import { Board, Counts, Label, TextArea, toneText, type Tone } from "~/components/tools/kit";
import { ToolPage, toolMeta } from "~/components/tools/tool-page";
import { NetworkIcon } from "~/components/ui/network-icon";
import { network, type NetworkKey } from "~/data/networks";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "noon" };

const description =
  "Paste your caption and instantly count your hashtags against every platform's 2026 limits, including Instagram's new 5-hashtag cap. Spot duplicates and over-limit posts before you publish. Free, no signup.";

export function meta() {
  return toolMeta({
    slug: "hashtag-counter",
    title: "Hashtag Counter: Check Hashtag Limits for Instagram, TikTok & More | Zilfu",
    description,
  });
}

const rules: { on: NetworkKey; check: (count: number) => [Tone, string] }[] = [
  {
    on: "instagram",
    check: (count) => {
      return count > 5 ? ["over", `${count} of 5. Too many`] : ["ok", `${count} of 5`];
    },
  },
  {
    on: "threads",
    check: (count) => {
      return count > 1 ? ["over", `${count} of 1 topic. Too many`] : ["ok", `${count} of 1 topic`];
    },
  },
  {
    on: "youtube",
    check: (count) => {
      return count > 60
        ? ["over", `${count}. Above 60, all are ignored`]
        : [count > 5 ? "warn" : "ok", `${count}. Best with 3 to 5`];
    },
  },
  {
    on: "tiktok",
    check: (count) => {
      return [count > 5 ? "warn" : "ok", `${count}. Best with 3 to 5`];
    },
  },
  {
    on: "x",
    check: (count) => {
      return [count > 2 ? "warn" : "ok", `${count}. Best with 1 or 2`];
    },
  },
  {
    on: "linkedin",
    check: (count) => {
      return [count > 5 ? "warn" : "ok", `${count}. Best with about 3`];
    },
  },
];

function Counter() {
  const [text, setText] = useState("");
  const tags = text.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  const seen = new Set<string>();

  const chips = tags.map((tag) => {
    const key = tag.toLowerCase();
    const double = seen.has(key);

    seen.add(key);

    return { tag, double };
  });

  return (
    <Board
      input={
        <>
          <Label htmlFor="caption">Your caption</Label>
          <TextArea
            id="caption"
            placeholder="Paste it with the #hashtags"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
          <Counts
            items={[
              [tags.length, "hashtags"],
              [seen.size, "different"],
              [tags.length - seen.size, "doubles"],
            ]}
          />
        </>
      }
    >
      <ul className="border-t border-deep/12">
        {rules.map(({ on, check }) => {
          const [tone, status] = check(tags.length);

          return (
            <li
              key={on}
              className="flex items-center justify-between gap-4 border-b border-deep/12 py-4.5"
            >
              <span className="flex items-center gap-2.5 text-lg font-medium tight">
                <NetworkIcon name={on} className="size-5" />
                {network(on).name}
              </span>
              <span className={cn("text-right tabular-nums", toneText[tone])}>{status}</span>
            </li>
          );
        })}
      </ul>
      {chips.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-1.5">
          {chips.map(({ tag, double }, index) => {
            return (
              <li
                key={index}
                className={cn(
                  "rounded-full bg-white px-3.5 py-1.5 font-medium tight",
                  double && "text-[#c22a2a] line-through",
                )}
              >
                {tag}
                {double && <span className="sr-only"> (double)</span>}
              </li>
            );
          })}
        </ul>
      )}
    </Board>
  );
}

export default function Page() {
  return (
    <ToolPage
      title="Instagram cut hashtags to five."
      rest="How many are in yours?"
      lead="Hashtag counter and limit checker. Paste your caption and see your hashtags against each network's current rules, including Instagram's drop from 30 to 5 in December 2025."
      pitch={{
        title: "Better still, keep them out of the caption.",
        body: "Zilfu puts your hashtags in a first comment that goes up by itself, minutes after the post. The caption stays readable.",
        to: "/features/first-comment",
        label: "See first comment",
      }}
      related={["character-counter", "instagram-line-break-generator", "instagram-font-generator"]}
    >
      <Counter />
    </ToolPage>
  );
}
