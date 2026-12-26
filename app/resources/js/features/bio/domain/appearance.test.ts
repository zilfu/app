import { expect, it } from "vitest";
import type { BioPageSettings } from "../types";
import { isHexColor, PALETTES, shuffleLook } from "./appearance";

function luminance(hex: string): number {
  const [r, g, blue] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;

    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
}

/** The contrast of two colors, as WCAG counts it. */
function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].toSorted((x, y) => {
    return x - y;
  });

  return (light + 0.05) / (dark + 0.05);
}

it("accepts the colors that the server does", () => {
  expect(isHexColor("#12abEF")).toBe(true);
  expect(isHexColor("#12abef80")).toBe(true);
  expect(isHexColor("#123")).toBe(false);
});

it.each(PALETTES)("keeps %s readable", (bg, text, button, buttonText) => {
  expect(contrast(bg, text)).toBeGreaterThan(4.5);
  expect(contrast(button, buttonText)).toBeGreaterThan(4.5);
});

it("shuffles to other colors", () => {
  const [bg, text, btn_bg, btn_text] = PALETTES[0];

  const current: BioPageSettings = {
    colors: { bg, text, btn_bg, btn_text, btn_border: null },
    btn_radius: "pill",
    font: "inter",
  };

  const look = shuffleLook(current, [{ value: "oswald" }], () => {
    return 0;
  });

  expect(look).toEqual({
    colors: {
      bg: PALETTES[1][0],
      text: PALETTES[1][1],
      btn_bg: PALETTES[1][2],
      btn_text: PALETTES[1][3],
      btn_border: null,
    },
    btn_radius: "sharp",
    font: "oswald",
  });
});
