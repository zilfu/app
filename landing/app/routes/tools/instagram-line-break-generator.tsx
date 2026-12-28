import { useState } from "react";
import { Board, CopyButton, Label, TextArea, Tip } from "~/components/tools/kit";
import { ToolPage, toolMeta } from "~/components/tools/tool-page";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const description =
  "Instagram removing your line breaks? Paste your caption, get a copy-ready version with clean spacing that actually survives posting. Works for captions, bios, and comments. Free, no signup.";

export function meta() {
  return toolMeta({
    slug: "instagram-line-break-generator",
    title: "Instagram Line Break Generator: Add Spaces to Captions & Bios | Zilfu",
    description,
  });
}

// A blank braille character (U+2800), which Instagram keeps.
const invisible = "⠀";

function format(text: string) {
  if (!text.trim()) {
    return "";
  }

  return text
    .split("\n")
    .map((line) => {
      const trimmed = line.replace(/\s+$/g, "");

      return trimmed === "" ? invisible : trimmed;
    })
    .join("\n")
    .replace(new RegExp(`^(${invisible}\\n)+`), "")
    .replace(new RegExp(`(\\n${invisible})+$`), "");
}

function Generator() {
  const [text, setText] = useState("");
  const output = format(text);

  return (
    <Board
      input={
        <>
          <Label htmlFor="caption">Your caption, with the space you want</Label>
          <TextArea
            id="caption"
            className="min-h-80"
            placeholder={
              "The winter blend is here.\n\nCocoa, orange and a long finish.\n\n\nRoasted on Monday, in your cup by Thursday."
            }
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
        </>
      }
    >
      <Label htmlFor="result">Ready for Instagram</Label>
      <TextArea
        id="result"
        className="min-h-80 bg-white"
        readOnly
        placeholder="It appears here as you type"
        value={output}
      />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <CopyButton text={output} look="ink">
          Copy the caption
        </CopyButton>
        <p className="text-slate tabular-nums">
          {Array.from(output).length.toLocaleString("en-US")} / 2,200 characters
        </p>
      </div>
      <Tip>
        Instagram closes up empty lines, and lines that end in a space. We take out those spaces and
        put an invisible character on each empty line, so the gap stays when you paste.
      </Tip>
    </Board>
  );
}

export default function Page() {
  return (
    <ToolPage
      title="Your caption, with room to breathe."
      rest="Even after you paste it."
      lead="Instagram line break generator. Write the caption the way you want it to look, copy the result and paste it. The spacing stays."
      pitch={{
        title: "Skip the pasting.",
        body: "Write your captions in Zilfu, see the post as it will look and let it go out at the hour you picked.",
        to: "/channels/instagram",
        label: "See Zilfu for Instagram",
      }}
      related={["instagram-font-generator", "character-counter", "hashtag-counter"]}
    >
      <Generator />
    </ToolPage>
  );
}
