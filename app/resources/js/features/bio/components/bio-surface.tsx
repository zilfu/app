import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { BUTTON_RADIUS } from "../domain/appearance";
import type { BioFontOption, BioPageSettings } from "../types";
import "../../../../css/bio-surface.css";

interface Props {
  settings: BioPageSettings;
  fonts: BioFontOption[];
  className?: string;
  children: ReactNode;
}

/** The public page's own look, at its real size. Mirrors resources/views/bio/show.blade.php. */
export function BioSurface({ settings, fonts, className, children }: Props) {
  const { colors } = settings;

  const font = fonts.find((f) => {
    return f.value === settings.font;
  });

  const style = {
    "--bio-bg": colors.bg,
    "--bio-text": colors.text,
    "--bio-btn-bg": colors.btn_bg,
    "--bio-btn-text": colors.btn_text,
    "--bio-btn-border": colors.btn_border ? `1px solid ${colors.btn_border}` : "none",
    "--bio-btn-radius": BUTTON_RADIUS[settings.btn_radius],
    "--bio-font": font?.family ?? "'Inter', system-ui, sans-serif",
  } as CSSProperties;

  return (
    <div
      className={cn("bio-surface min-h-full transition-colors duration-300", className)}
      style={style}
    >
      <div className="bio-container">
        {children}
        <footer className="bio-footer">
          <a>zilfu.app</a>
        </footer>
      </div>
    </div>
  );
}
