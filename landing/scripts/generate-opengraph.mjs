/**
 * Generate public/images/opengraph.jpg, the image for every page of the app.
 *
 * Run this by hand when the look of the site changes. It needs macOS, for `sips`.
 */
import { execFileSync } from "node:child_process";
import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { h, HAZE, INK, logo, picture, render, screenshot, sheet, TRACKING } from "./og-card.mjs";

/** The landing site and the app both serve it. */
const TARGETS = [
  new URL("../public/images/opengraph.jpg", import.meta.url),
  new URL("../../app/public/images/opengraph.jpg", import.meta.url),
];

const SIZE = 62;

const card = sheet({ alignItems: "center", paddingTop: 40 }, [
  logo(42, INK),
  h(
    "div",
    { display: "flex", marginTop: 20, fontSize: SIZE, letterSpacing: SIZE * TRACKING, color: INK },
    [
      "Write it once.",
      h("div", { marginLeft: SIZE * 0.24, color: HAZE }, "Post it to eight networks."),
    ],
  ),
  picture(screenshot, 980, 457, {
    marginTop: 34,
    flexShrink: 0,
    borderRadius: 24,
    border: "1px solid #dfe6ee",
  }),
]);

const scratch = await mkdtemp(join(tmpdir(), "opengraph-"));
const source = join(scratch, "opengraph.png");
const output = join(scratch, "opengraph.jpg");

await writeFile(source, await render(card));
execFileSync(
  "sips",
  ["-s", "format", "jpeg", "-s", "formatOptions", "90", source, "--out", output],
  {
    stdio: "ignore",
  },
);

for (const target of TARGETS) {
  await copyFile(output, fileURLToPath(target));
}

await rm(scratch, { recursive: true, force: true });
console.log("Wrote public/images/opengraph.jpg (landing and app)");
