import { useState } from "react";
import { Board, Choice, CopyButton, Counts, Label, TextArea, Tip } from "~/components/tools/kit";
import { ToolPage, toolMeta } from "~/components/tools/tool-page";
import type { PageHandle } from "~/layouts/app-layout";
import { xLength } from "~/lib/post-length";

export const handle: PageHandle = { hour: "night" };

const description =
  "Paste long text and split it into a ready-to-post thread for X (280 characters) or Threads (500), smart breaks at paragraphs and sentences, optional 1/n numbering, copy each post in a click. Free, no signup.";

export function meta() {
  return toolMeta({
    slug: "thread-splitter",
    title: "Free Thread Splitter for X & Threads: Turn Long Text Into a Thread | Zilfu",
    description,
  });
}

const platforms = [
  { value: "x", label: "X, 280", limit: 280 },
  { value: "threads", label: "Threads, 500", limit: 500 },
] as const;

type Platform = (typeof platforms)[number]["value"];

const numberings = [
  { value: "on", label: "Add (1/n)" },
  { value: "off", label: "None" },
] as const;

function measure(text: string, platform: Platform) {
  return platform === "x" ? xLength(text) : Array.from(text).length;
}

// Split by paragraphs, then sentences, then words, and only cut words that are longer
// than a post.
function split(text: string, max: number, platform: Platform) {
  const length = (value: string) => {
    return measure(value, platform);
  };

  const hardSlice = (word: string) => {
    const parts: string[] = [];
    let current = "";

    for (const char of word) {
      if (current && length(current + char) > max) {
        parts.push(current);
        current = "";
      }

      current += char;
    }

    return current ? [...parts, current] : parts;
  };

  const pack = (units: string[], separator: string, fallback: (unit: string) => string[]) => {
    const chunks: string[] = [];
    let current = "";

    for (const unit of units) {
      if (length(unit) > max) {
        if (current) {
          chunks.push(current);
          current = "";
        }

        chunks.push(...fallback(unit));
        continue;
      }

      const candidate = current ? current + separator + unit : unit;

      if (length(candidate) > max) {
        chunks.push(current);
        current = unit;
      } else {
        current = candidate;
      }
    }

    return current ? [...chunks, current] : chunks;
  };

  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => {
      return paragraph.trim();
    })
    .filter(Boolean);

  return pack(paragraphs, "\n\n", (paragraph) => {
    return pack(paragraph.split(/(?<=[.!?…])\s+/), " ", (sentence) => {
      return pack(sentence.split(/\s+/), " ", hardSlice);
    });
  });
}

function Splitter() {
  const [text, setText] = useState("");
  const [platform, setPlatform] = useState<Platform>("x");
  const [numbering, setNumbering] = useState<"on" | "off">("on");

  const { limit } = platforms.find((item) => {
    return item.value === platform;
  })!;

  // Leaves room for " (12/34)".
  const posts = text.trim()
    ? split(text.trim(), Math.max(40, limit - (numbering === "on" ? 8 : 0)), platform)
    : [];

  const thread = posts.map((post, index) => {
    return numbering === "on" && posts.length > 1 ? `${post} (${index + 1}/${posts.length})` : post;
  });

  return (
    <Board
      input={
        <>
          <div className="mb-7 flex flex-wrap gap-x-8 gap-y-5">
            <Choice label="For" options={platforms} value={platform} onChange={setPlatform} />
            <Choice
              label="Numbers"
              options={numberings}
              value={numbering}
              onChange={setNumbering}
            />
          </div>
          <Label htmlFor="long-text">Your long text</Label>
          <TextArea
            id="long-text"
            className="min-h-80"
            placeholder="Paste the whole thing"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
          <Counts
            items={[
              [Array.from(text).length, "characters"],
              [thread.length, "posts"],
            ]}
          />
        </>
      }
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-2xl heading">Your thread</p>
        <CopyButton text={thread.join("\n\n")} look="ink">
          Copy all of it
        </CopyButton>
      </div>
      {thread.length === 0 ? (
        <Tip className="mt-5 text-lg">
          It appears here as you paste. We cut between paragraphs first, then between sentences, and
          never in the middle of a word that fits.
        </Tip>
      ) : (
        <ol className="mt-5 grid gap-3">
          {thread.map((post, index) => {
            return (
              <li key={index} className="rounded-2xl bg-white p-5 sm:rounded-3xl">
                <p className="text-lg leading-relaxed wrap-anywhere whitespace-pre-wrap">{post}</p>
                <div className="mt-4 flex items-center justify-between gap-4">
                  <span className="text-slate tabular-nums">
                    {measure(post, platform)} / {limit}
                  </span>
                  <CopyButton text={post}>
                    Copy<span className="sr-only"> post {index + 1}</span>
                  </CopyButton>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Board>
  );
}

export default function Page() {
  return (
    <ToolPage
      title="Paste the essay."
      rest="Get the thread."
      lead="Free thread splitter for X and Threads. Long text goes in, posts of the right length come out, cut at the paragraphs and sentences and numbered if you like."
      pitch={{
        title: "Tell an assistant to post it.",
        body: 'Connect Claude or another assistant to Zilfu and say "turn these notes into a thread for Tuesday". It lands on your calendar.',
        to: "/features/ai-assistant",
        label: "See the AI assistant connection",
      }}
      related={["character-counter", "hashtag-counter", "instagram-line-break-generator"]}
    >
      <Splitter />
    </ToolPage>
  );
}
