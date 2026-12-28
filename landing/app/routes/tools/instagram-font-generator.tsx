import { useState } from "react";
import { CopyButton, Label, TextInput } from "~/components/tools/kit";
import { ToolPage, toolMeta } from "~/components/tools/tool-page";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "dusk" };

const description =
  "Turn plain text into 𝐛𝐨𝐥𝐝, 𝘪𝘵𝘢𝘭𝘪𝘤, 𝓈𝒸𝓇𝒾𝓅𝓉, and 19 more font styles for your Instagram bio, captions, and comments. Copy and paste in one click. Works on X, TikTok, LinkedIn too. Free, no signup.";

export function meta() {
  return toolMeta({
    slug: "instagram-font-generator",
    title: "Instagram Font Generator: Copy & Paste Fancy Text Fonts (Free) | Zilfu",
    description,
  });
}

const upperA = "A".charCodeAt(0);
const lowerA = "a".charCodeAt(0);
const zero = "0".charCodeAt(0);

// Get a function that converts letters and digits to a Unicode alphabet. `exceptions` has
// the letters that it lacks.
function mapper(
  upperBase: number | null,
  lowerBase: number | null,
  digitBase: number | null = null,
  exceptions: Record<string, string> = {},
) {
  return (text: string) => {
    return Array.from(text)
      .map((char) => {
        if (exceptions[char]) {
          return exceptions[char];
        }

        const code = char.charCodeAt(0);

        if (char >= "A" && char <= "Z" && upperBase) {
          return String.fromCodePoint(upperBase + code - upperA);
        }

        if (char >= "a" && char <= "z" && lowerBase) {
          return String.fromCodePoint(lowerBase + code - lowerA);
        }

        if (char >= "0" && char <= "9" && digitBase) {
          return String.fromCodePoint(digitBase + code - zero);
        }

        return char;
      })
      .join("");
  };
}

function charMap(alphabet: string, extras: Record<string, string> = {}) {
  const letters = Array.from(alphabet);
  const table: Record<string, string> = { ...extras };

  for (let index = 0; index < 26; index++) {
    table[String.fromCharCode(lowerA + index)] = letters[index];
    table[String.fromCharCode(upperA + index)] = letters[index];
  }

  return (text: string) => {
    return Array.from(text)
      .map((char) => {
        return table[char] || char;
      })
      .join("");
  };
}

function combining(mark: string) {
  return (text: string) => {
    return Array.from(text)
      .map((char) => {
        return /\s/.test(char) ? char : char + mark;
      })
      .join("");
  };
}

const upsideDown = charMap("ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz", {
  ".": "˙",
  ",": "'",
  "?": "¿",
  "!": "¡",
  "'": ",",
  "(": ")",
  ")": "(",
  _: "‾",
});

const fullwidth = mapper(0xff21, 0xff41, 0xff10);

const squared = mapper(0x1f130, null);

const styles: { name: string; transform: (text: string) => string }[] = [
  { name: "Bold", transform: mapper(0x1d400, 0x1d41a, 0x1d7ce) },
  { name: "Italic", transform: mapper(0x1d434, 0x1d44e, null, { h: "ℎ" }) },
  { name: "Bold Italic", transform: mapper(0x1d468, 0x1d482) },
  {
    name: "Script (cursive)",
    transform: mapper(0x1d49c, 0x1d4b6, null, {
      B: "ℬ",
      E: "ℰ",
      F: "ℱ",
      H: "ℋ",
      I: "ℐ",
      L: "ℒ",
      M: "ℳ",
      R: "ℛ",
      e: "ℯ",
      g: "ℊ",
      o: "ℴ",
    }),
  },
  { name: "Bold Script", transform: mapper(0x1d4d0, 0x1d4ea) },
  {
    name: "Fraktur (gothic)",
    transform: mapper(0x1d504, 0x1d51e, null, { C: "ℭ", H: "ℌ", I: "ℑ", R: "ℜ", Z: "ℨ" }),
  },
  { name: "Bold Fraktur", transform: mapper(0x1d56c, 0x1d586) },
  {
    name: "Double-struck (outline)",
    transform: mapper(0x1d538, 0x1d552, 0x1d7d8, {
      C: "ℂ",
      H: "ℍ",
      N: "ℕ",
      P: "ℙ",
      Q: "ℚ",
      R: "ℝ",
      Z: "ℤ",
    }),
  },
  { name: "Sans-serif", transform: mapper(0x1d5a0, 0x1d5ba, 0x1d7e2) },
  { name: "Sans-serif Bold", transform: mapper(0x1d5d4, 0x1d5ee, 0x1d7ec) },
  { name: "Sans-serif Italic", transform: mapper(0x1d608, 0x1d622) },
  { name: "Sans-serif Bold Italic", transform: mapper(0x1d63c, 0x1d656) },
  { name: "Monospace (typewriter)", transform: mapper(0x1d670, 0x1d68a, 0x1d7f6) },
  {
    name: "Fullwidth (vaporwave)",
    transform: (text) => {
      return fullwidth(text).replace(/ /g, "　");
    },
  },
  {
    name: "Circled",
    transform: mapper(0x24b6, 0x24d0, null, {
      0: "⓪",
      1: "①",
      2: "②",
      3: "③",
      4: "④",
      5: "⑤",
      6: "⑥",
      7: "⑦",
      8: "⑧",
      9: "⑨",
    }),
  },
  {
    name: "Squared",
    transform: (text) => {
      return squared(text.toUpperCase());
    },
  },
  { name: "Small caps", transform: charMap("ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ") },
  {
    name: "Upside down",
    transform: (text) => {
      return Array.from(upsideDown(text)).toReversed().join("");
    },
  },
  { name: "Strikethrough", transform: combining("̶") },
  { name: "Underline", transform: combining("̲") },
  {
    name: "Sparkles",
    transform: (text) => {
      return text.trim() ? `✨ ${text} ✨` : text;
    },
  },
  {
    name: "Ornamental",
    transform: (text) => {
      return text.trim() ? `꧁˙✧ ${text} ✧˙꧂` : text;
    },
  },
];

const sample = "Fresh rolls at eight";

function Generator() {
  const [text, setText] = useState(sample);

  return (
    <div className="rounded-3xl bg-mist p-3 sm:rounded-4xl">
      <div className="rounded-2xl bg-white p-5 shadow-float sm:rounded-3xl sm:p-8">
        <Label htmlFor="text">Your text</Label>
        <TextInput
          id="text"
          className="h-16 text-2xl font-medium"
          autoComplete="off"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
      </div>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {styles.map((style) => {
          const output = style.transform(text || sample);

          return (
            <li
              key={style.name}
              className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4 pl-5 sm:rounded-3xl sm:pl-6"
            >
              <span className="min-w-0">
                <span className="block text-sm text-slate">{style.name}</span>
                <span className="mt-0.5 block text-xl wrap-anywhere">{output}</span>
              </span>
              <CopyButton text={output}>
                Copy<span className="sr-only"> {style.name}</span>
              </CopyButton>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Page() {
  return (
    <ToolPage
      title="Instagram has one font."
      rest="Here are 22 more."
      lead="Instagram font generator. Type once, copy the style you like and paste it into your bio, a caption or a comment. It works on X, TikTok and LinkedIn too."
      pitch={{
        title: "A bio that looks good. And a link that sells.",
        body: "The bio gets you one link. Zilfu turns it into a page with your shop, your bookings and your latest video, in your own colors.",
        to: "/features/link-in-bio",
        label: "See link in bio",
      }}
      related={["instagram-line-break-generator", "character-counter", "instagram-grid-maker"]}
    >
      <Generator />
    </ToolPage>
  );
}
