import type { BioFontOption, BioPageSettings } from "../types";

/** Mirrored in the server's BioPage::cssVariables(). */
export const BUTTON_RADIUS: Record<BioPageSettings["btn_radius"], string> = {
  sharp: "0.25rem",
  rounded: "0.75rem",
  pill: "9999px",
};

/** The same rule as the server's, with or without an alpha channel. */
export function isHexColor(value: string): boolean {
  return /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(value);
}

/** Colors that go together: the background, the text, the button and the button's text. */
export const PALETTES = [
  ["#fff1e6", "#5c2a1e", "#e4572e", "#1f0b05"],
  ["#0b132b", "#e6edf7", "#5bc0be", "#0b132b"],
  ["#f3e8ff", "#3b1c62", "#6d28d9", "#ffffff"],
  ["#1b4332", "#e9f5ec", "#b7e4c7", "#1b4332"],
  ["#ffe8ef", "#6b1030", "#a3154a", "#ffffff"],
  ["#fef9c3", "#3f3a10", "#1f2937", "#fef9c3"],
  ["#1c1917", "#f5ede4", "#f59e0b", "#1c1917"],
  ["#e0f2fe", "#0c3a56", "#075985", "#ffffff"],
  ["#312e81", "#eef2ff", "#fbbf24", "#312e81"],
  ["#e7efe3", "#26361f", "#3f5b34", "#ffffff"],
  ["#7f1d1d", "#fff1ec", "#fecaca", "#7f1d1d"],
  ["#111827", "#f9fafb", "#f472b6", "#111827"],
] as const;

/** Make up a look, with other colors than the current ones. */
export function shuffleLook(
  current: BioPageSettings,
  fonts: Pick<BioFontOption, "value">[],
  random: () => number = Math.random,
): BioPageSettings {
  const pick = <T>(options: readonly T[]): T => {
    return options[Math.floor(random() * options.length)];
  };

  const [bg, text, btn_bg, btn_text] = pick(
    PALETTES.filter((palette) => {
      return palette[0] !== current.colors.bg;
    }),
  );

  return {
    colors: { bg, text, btn_bg, btn_text, btn_border: null },
    btn_radius: pick(Object.keys(BUTTON_RADIUS) as BioPageSettings["btn_radius"][]),
    font: pick(fonts).value,
  };
}
