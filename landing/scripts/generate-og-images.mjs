/** Generate the Open Graph images of the landing site, after its build. */
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import { collectOgEntries } from "./og-manifest.mjs";

const MANIFEST = new URL("../build/og-manifest.json", import.meta.url);
const FONTS = new URL("../resources/fonts/", import.meta.url);
const OUTPUT = new URL("../build/client/images/og/", import.meta.url);

const WIDTH = 1200;
const HEIGHT = 630;

/** The dark colors of @zilfu/design: --background, --foreground and --muted-foreground. */
const SURFACE = "#0a0a0a";
const TITLE = "#fafafa";
const MUTED = "#a1a1a1";

const PADDING = 72;

/** The width of the title, which is narrower than the image so that it wraps well. */
const COLUMN = 900;

/** The same as the site's `tracking-tight`. */
const TRACKING = -0.025;
const LINE_HEIGHT = 1.1;

const TITLE_MAX = 68;
const TITLE_MIN = 40;

/**
 * The average width of a letter, relative to the font size. Only used to estimate the
 * number of lines.
 */
const ADVANCE = 0.5;

/** The space between words, half of it on each side. */
const WORD_SPACE = 0.22;

/** Extra space, in case a line is wider than estimated. */
const SAFETY = 10;

/** The logo is outside of the layout, so the title is centered on the whole image. */
const WORDMARK_SIZE = 34;
const WORDMARK_BOTTOM = 44;
const CLEARANCE = WORDMARK_BOTTOM + WORDMARK_SIZE + 40;

const h = (type, style, children) => {
  return { type, props: { style, children } };
};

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

const BACKDROP = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <defs>
    <pattern id="dots" width="30" height="30" patternUnits="userSpaceOnUse" x="15" y="15">
      <circle cx="15" cy="15" r="1.4" fill="#ffffff" fill-opacity="0.16"/>
    </pattern>
    <radialGradient id="fade" cx="50%" cy="45%" r="62%">
      <stop offset="0" stop-color="#fff" stop-opacity="1"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <mask id="vignette"><rect width="100%" height="100%" fill="url(#fade)"/></mask>
    <radialGradient id="glow" cx="50%" cy="0%" r="55%">
      <stop offset="0" stop-color="#fff" stop-opacity="0.08"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#dots)" mask="url(#vignette)"/>
  <rect width="100%" height="100%" fill="url(#glow)"/>
</svg>`;

/** A grid of dots that fades out. An SVG, because Satori can't repeat gradients. */
const backdrop = () => {
  return {
    type: "img",
    props: {
      src: `data:image/svg+xml;base64,${Buffer.from(BACKDROP).toString("base64")}`,
      width: WIDTH,
      height: HEIGHT,
      style: { position: "absolute", top: 0, left: 0 },
    },
  };
};

const card = (entry) => {
  const title = clean(entry.title);
  const [head, tail] = split(title);

  const available = HEIGHT - CLEARANCE * 2 - SAFETY;
  const size = fit(title.replace(" — ", " "), available);

  return h(
    "div",
    {
      position: "relative",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      // Without this, Satori adds the padding to the width of the image.
      boxSizing: "border-box",
      width: WIDTH,
      height: HEIGHT,
      padding: `${CLEARANCE}px ${PADDING}px`,
      backgroundColor: SURFACE,
      fontFamily: "Outfit",
    },
    [
      backdrop(),
      h(
        "div",
        {
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          width: COLUMN,
          fontSize: size,
          fontWeight: 600,
          lineHeight: LINE_HEIGHT,
          letterSpacing: size * TRACKING,
        },
        [...words(head, TITLE, size), ...words(tail, MUTED, size)],
      ),
      h(
        "div",
        {
          position: "absolute",
          bottom: WORDMARK_BOTTOM,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          fontSize: WORDMARK_SIZE,
          fontWeight: 600,
          letterSpacing: WORDMARK_SIZE * TRACKING,
          color: TITLE,
        },
        "Zilfu",
      ),
    ],
  );
};

/** Get the font as a static file, because Satori can't read woff2 or variable fonts. */
const font = async (file, weight) => {
  return {
    name: "Outfit",
    data: await readFile(new URL(file, FONTS)),
    weight,
    style: "normal",
  };
};

const fonts = [await font("Outfit-600.woff", 600)];

const build = await import("../build/server/index.js");
const entries = await collectOgEntries(build);

// Also removes the images of deleted pages.
await rm(OUTPUT, { recursive: true, force: true });

for (const entry of entries) {
  const svg = await satori(card(entry), { width: WIDTH, height: HEIGHT, fonts });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: WIDTH } }).render().asPng();

  const name = entry.path === "/" ? "home" : entry.path.replace(/^\//, "");
  const file = fileURLToPath(new URL(`${name}.png`, OUTPUT));

  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, png);
}

await writeFile(MANIFEST, `${JSON.stringify(entries, null, 2)}\n`);
console.log(`Wrote ${entries.length} Open Graph cards to build/client/images/og/`);
