import { Button } from "@zilfu/design/button";
import { Undo2Icon, XIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import { BUTTON_RADIUS, isHexColor } from "../domain/appearance";
import type { BioFontOption, BioPageSettings, BioThemeOption } from "../types";
import type { useBioLook } from "../use-cases/use-bio-look";
import { BioPanel, BioSectionHeader } from "./bio-layout";
import type { PreviewContent } from "./bio-preview";
import { BioThemePicker } from "./bio-theme-picker";

export function BioThemeSection({
  look,
  content,
  themes,
  selected,
}: {
  look: ReturnType<typeof useBioLook>;
  content: PreviewContent;
  themes: BioThemeOption[];
  selected: string;
}) {
  return (
    <>
      <BioSectionHeader title="Theme" description="Pick a look. You can change its colours after.">
        {look.canUndo && (
          <Button type="button" variant="outline" onClick={look.undo}>
            <Undo2Icon />
            Undo
          </Button>
        )}
      </BioSectionHeader>
      <BioPanel className="p-4 sm:p-5">
        <BioThemePicker
          content={content}
          themes={themes}
          selected={selected}
          onSelect={look.select}
          onShuffle={look.shuffle}
        />
      </BioPanel>
    </>
  );
}

const COLOURS = [
  { key: "bg", label: "Background" },
  { key: "text", label: "Text" },
  { key: "btn_bg", label: "Buttons" },
  { key: "btn_text", label: "Button text" },
  { key: "btn_border", label: "Button border" },
] as const;

const BUTTON_SHAPES = [
  { value: "sharp", label: "Sharp" },
  { value: "rounded", label: "Rounded" },
  { value: "pill", label: "Pill" },
] as const;

interface LookProps {
  settings: BioPageSettings;
  onChange: (settings: BioPageSettings) => void;
}

export function BioColoursSection({ settings, onChange }: LookProps) {
  const { colors } = settings;

  const setColour = (key: keyof BioPageSettings["colors"], value: string | null) => {
    onChange({ ...settings, colors: { ...colors, [key]: value } });
  };

  return (
    <>
      <BioSectionHeader title="Colours" description="Of your page and its buttons." />
      <BioPanel className="divide-y">
        {COLOURS.map(({ key, label }) => {
          return (
            <ColourRow
              key={key}
              label={label}
              value={colors[key]}
              onChange={(value) => {
                return setColour(key, value);
              }}
              onClear={
                key === "btn_border"
                  ? () => {
                      return setColour(key, null);
                    }
                  : undefined
              }
            />
          );
        })}
      </BioPanel>
      <section aria-labelledby="bio-button-shape" className="flex flex-col gap-3">
        <h2 id="bio-button-shape" className="text-sm font-medium">
          Button shape
        </h2>
        <BioPanel className="p-4 sm:p-5">
          <div role="group" aria-label="Button shape" className="grid grid-cols-3 gap-4">
            {BUTTON_SHAPES.map(({ value, label }) => {
              const isSelected = settings.btn_radius === value;

              return (
                <button
                  key={value}
                  type="button"
                  aria-label={label}
                  aria-pressed={isSelected}
                  onClick={() => {
                    return onChange({ ...settings, btn_radius: value });
                  }}
                  className={cn(OPTION, "px-4", isSelected && SELECTED)}
                  style={{ backgroundColor: colors.bg }}
                >
                  <span
                    className="flex h-9 w-full items-center justify-center text-xs font-medium"
                    style={{
                      backgroundColor: colors.btn_bg,
                      color: colors.btn_text,
                      border: colors.btn_border ? `1px solid ${colors.btn_border}` : undefined,
                      borderRadius: BUTTON_RADIUS[value],
                    }}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </BioPanel>
      </section>
    </>
  );
}

const OPTION =
  "flex h-24 cursor-pointer flex-col items-center justify-center rounded-xl ring-1 ring-foreground/12 outline-none transition-shadow hover:ring-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50";

const SELECTED = "ring-2 ring-primary ring-offset-2 ring-offset-card hover:ring-primary";

function ColourRow({
  label,
  value,
  onChange,
  onClear,
}: {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
  /** For a colour that can be left out. */
  onClear?: () => void;
}) {
  // What is being typed, until it is a colour.
  const [typed, setTyped] = useState<string | null>(null);

  return (
    <div className="flex h-15 items-center gap-3.5 px-4">
      <span className="relative size-9 shrink-0 overflow-hidden rounded-lg ring-1 ring-foreground/15 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
        {value ? (
          <span className="absolute inset-0" style={{ backgroundColor: value }} />
        ) : (
          <span className="absolute top-1/2 left-1/2 h-px w-[140%] -translate-1/2 -rotate-45 bg-muted-foreground/50" />
        )}
        <input
          type="color"
          aria-label={`${label} colour`}
          value={(value ?? "#cccccc").slice(0, 7)}
          onChange={(e) => {
            return onChange(e.target.value);
          }}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </span>
      <span className="flex-1 truncate text-sm font-medium">{label}</span>
      {onClear && value && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Remove ${label.toLowerCase()}`}
          onClick={onClear}
        >
          <XIcon className="text-muted-foreground" />
        </Button>
      )}
      <input
        value={typed ?? value ?? ""}
        placeholder="None"
        spellCheck={false}
        aria-label={`${label} hex value`}
        onChange={(e) => {
          const next = e.target.value.trim();

          setTyped(next);

          if (isHexColor(next)) {
            onChange(next);
          }
        }}
        onBlur={() => {
          return setTyped(null);
        }}
        className="w-20 rounded-sm bg-transparent text-right text-sm text-muted-foreground uppercase tabular-nums outline-none placeholder:normal-case focus:text-foreground"
      />
    </div>
  );
}

export function BioFontSection({
  settings,
  onChange,
  fonts,
}: LookProps & { fonts: BioFontOption[] }) {
  return (
    <>
      <BioSectionHeader title="Font" description="For everything on your page." />
      <BioPanel className="p-4 sm:p-5">
        <div role="group" aria-label="Font" className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {fonts.map((font) => {
            const isSelected = settings.font === font.value;

            return (
              <button
                key={font.value}
                type="button"
                aria-label={font.label}
                aria-pressed={isSelected}
                onClick={() => {
                  return onChange({ ...settings, font: font.value });
                }}
                className={cn(OPTION, "gap-1", isSelected && SELECTED)}
                style={{ fontFamily: font.family }}
              >
                <span className="text-3xl leading-none font-semibold">Aa</span>
                <span className="mt-1 text-xs text-muted-foreground">{font.label}</span>
              </button>
            );
          })}
        </div>
      </BioPanel>
    </>
  );
}
