import { useState } from "react";
import { shuffleLook } from "../domain/appearance";
import type { BioFontOption, BioThemeOption } from "../types";
import type { BioDraft, useBioDraft } from "./use-bio-draft";

type Look = Pick<BioDraft, "theme" | "settings">;

/** Change the whole look of the page at once, and go back to the looks before it. */
export function useBioLook(
  { draft, setTheme, setSettings }: ReturnType<typeof useBioDraft>,
  themes: BioThemeOption[],
  fonts: BioFontOption[],
) {
  // The looks that a theme or a shuffle replaced, newest last.
  const [replaced, setReplaced] = useState<Look[]>([]);

  const keep = () => {
    setReplaced([...replaced, { theme: draft.theme, settings: draft.settings }]);
  };

  const select = (theme: BioThemeOption) => {
    keep();
    setTheme(theme);
  };

  const shuffle = () => {
    keep();
    setSettings(shuffleLook(draft.settings, fonts));
  };

  const undo = () => {
    const look = replaced.at(-1);

    const theme = themes.find((option) => {
      return option.value === look?.theme;
    });

    if (look && theme) {
      if (look.theme !== draft.theme) {
        setTheme(theme);
      }

      setSettings(look.settings);
    }

    setReplaced(replaced.slice(0, -1));
  };

  return { select, shuffle, undo, canUndo: replaced.length > 0 };
}
