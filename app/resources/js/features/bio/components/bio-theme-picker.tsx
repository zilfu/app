import { CheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import type { BioThemeOption } from "../types";
import { BioPreview, type PreviewContent } from "./bio-preview";

const TILE =
  "h-52 overflow-hidden rounded-xl ring-1 ring-foreground/12 outline-none transition-shadow";

interface Props {
  /** The page, which is shown in each theme. */
  content: PreviewContent;
  themes: BioThemeOption[];
  selected: string;
  onSelect: (theme: BioThemeOption) => void;
  /** Make up a look. */
  onShuffle?: () => void;
}

/** The page itself in each theme. */
export function BioThemePicker({ content, themes, selected, onSelect, onShuffle }: Props) {
  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-2 gap-x-4 gap-y-5">
      {themes.map((theme) => {
        const isSelected = theme.value === selected;

        return (
          <Tile
            key={theme.value}
            label={theme.label}
            isSelected={isSelected}
            onPress={() => {
              return onSelect(theme);
            }}
          >
            <div
              className={cn(
                TILE,
                isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-card",
              )}
            >
              <BioPreview
                {...content}
                isThumbnail
                settings={theme.settings}
                className="[zoom:0.46]"
              />
            </div>
          </Tile>
        );
      })}
      {onShuffle && (
        <button
          type="button"
          onClick={onShuffle}
          className="h-52 cursor-pointer rounded-xl border border-dashed border-foreground/25 text-sm font-medium text-muted-foreground transition-colors outline-none hover:border-foreground/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Surprise me
        </button>
      )}
    </div>
  );
}

function Tile({
  label,
  isSelected,
  onPress,
  children,
}: {
  label: string;
  isSelected: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      {children}
      <p aria-hidden className="mt-2 flex items-center gap-1.5 text-sm font-medium">
        {label}
        {isSelected && <CheckIcon className="size-4 text-primary" />}
      </p>
      <button
        type="button"
        aria-label={label}
        aria-pressed={isSelected}
        onClick={onPress}
        className="absolute inset-0 cursor-pointer rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />
    </div>
  );
}
