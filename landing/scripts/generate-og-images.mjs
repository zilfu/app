/** Generate the Open Graph images of the landing site, after its build. */
import { mkdir, writeFile, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { h, HAZE, HEIGHT, INK, INSET, logo, render, sheet, TRACKING } from "./og-card.mjs";
import { collectOgEntries } from "./og-manifest.mjs";

const MANIFEST = new URL("../build/og-manifest.json", import.meta.url);
const OUTPUT = new URL("../build/client/images/og/", import.meta.url);

const PADDING = 64;
const LOGO = 50;

/** The width of the title, which is narrower than the sheet so that it wraps well. */
const COLUMN = 960;
const LINE_HEIGHT = 1.06;

const TITLE_MAX = 120;
const TITLE_MIN = 46;

/**
 * The average width of a letter, relative to the font size. Only used to estimate the
 * number of lines.
 */
const ADVANCE = 0.5;

/** The space between words, half of it on each side. */
const WORD_SPACE = 0.22;

/** Extra space, in case a line is wider than estimated. */
const SAFETY = 10;

/** Estimate how many lines a title takes at a font size. */
const linesAt = (title, size) => {
  let lines = 1;
  let current = "";

  for (const word of title.split(" ")) {
    const candidate = current ? `${current} ${word}` : word;

    if (candidate.length * size * ADVANCE > COLUMN && current !== "") {
      lines++;
      current = word;
    } else {
      current = candidate;
    }
  }

  return lines;
};

/** Get the largest font size that fits the title. */
const fit = (title, available) => {
  for (let size = TITLE_MAX; size > TITLE_MIN; size -= 2) {
    if (linesAt(title, size) * size * LINE_HEIGHT <= available) {
      return size;
    }
  }

  return TITLE_MIN;
};

/** Remove the site's name from the title. */
const clean = (title) => {
  return title
    .replace(/\s*[|—–-]\s*Zilfu\s*$/u, "")
    .replace(/^Zilfu\s*[|—–-]\s*/u, "")
    .trim();
};

/**
 * Split a title such as "Buffer Alternative — Flat Plans" in two. The second part is
 * shown in gray.
 */
const split = (title) => {
  const dash = title.match(/^(.+?)\s+—\s+(.+)$/u);

  if (dash) {
    return [`${dash[1]}.`, dash[2]];
  }

  const colon = title.match(/^(.+?:)\s+(.+)$/u);

  return colon ? [colon[1], colon[2]] : [title, ""];
};

const words = (text, color, size) => {
  return text
    .split(" ")
    .filter(Boolean)
    .map((word) => {
      return h(
        "div",
        { padding: `0 ${(size * WORD_SPACE) / 2}px`, letterSpacing: size * TRACKING, color },
        word,
      );
    });
};

const card = (entry) => {
  const title = clean(entry.title);
  const [head, tail] = split(title);

  const available = HEIGHT - INSET - PADDING * 2 - LOGO - 40 - SAFETY;
  const size = fit(title.replace(" — ", " "), available);

  return sheet({ justifyContent: "space-between", padding: PADDING }, [
    h(
      "div",
      {
        display: "flex",
        flexWrap: "wrap",
        width: COLUMN,
        // The first word starts at the edge of the sheet's text, not half a space after it.
        marginLeft: (size * WORD_SPACE) / -2,
        fontSize: size,
        lineHeight: LINE_HEIGHT,
      },
      [...words(head, INK, size), ...words(tail, HAZE, size)],
    ),
    logo(LOGO, INK),
  ]);
};

const build = await import("../build/server/index.js");
const entries = await collectOgEntries(build);

// Also removes the images of deleted pages.
await rm(OUTPUT, { recursive: true, force: true });

for (const entry of entries) {
  const png = await render(card(entry));

  const name = entry.path === "/" ? "home" : entry.path.replace(/^\//, "");
  const file = fileURLToPath(new URL(`${name}.png`, OUTPUT));

  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, png);
}

await writeFile(MANIFEST, `${JSON.stringify(entries, null, 2)}\n`);
console.log(`Wrote ${entries.length} Open Graph cards to build/client/images/og/`);
