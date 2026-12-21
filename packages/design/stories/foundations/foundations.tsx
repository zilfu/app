import * as React from "react";
import { Button } from "../../src/components/button";
import { Input } from "../../src/components/input";
import { cn } from "../../src/lib/utils";

/* ------------------------------------------------------------------------ */
/* Colors                                                                    */
/* ------------------------------------------------------------------------ */

type Token = { name: string; utility: string; usage: string };

/** Reads a token's resolved value inside a light or dark subtree. */
function useTokenValue(name: string) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [value, setValue] = React.useState("");

  React.useEffect(() => {
    if (ref.current) {
      setValue(getComputedStyle(ref.current).getPropertyValue(`--${name}`).trim());
    }
  }, [name]);

  return [ref, value] as const;
}

function Swatch({ name, theme }: { name: string; theme: "light" | "dark" }) {
  const [ref, value] = useTokenValue(name);

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", theme === "dark" && "dark")}>
      {/* Each swatch sits on its own theme's canvas, so translucent tokens read true. */}
      <span className="p-1 rounded-[10px] bg-background ring-1 ring-foreground/10">
        <span
          ref={ref}
          className="h-8 block rounded-md ring-1 ring-foreground/10 ring-inset"
          style={{ background: `var(--${name})` }}
        />
      </span>
      <span className="font-mono truncate text-[11px] text-muted-foreground">{value}</span>
    </div>
  );
}

export function ColorTable({ tokens }: { tokens: Token[] }) {
  return (
    <div className="overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10">
      <div className="gap-4 px-4 py-2.5 text-xs font-medium grid grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_8rem_8rem] border-b text-muted-foreground">
        <span>Token</span>
        <span>Use it for</span>
        <span>Light</span>
        <span>Dark</span>
      </div>
      {tokens.map((token) => {
        return (
          <div
            key={token.name}
            className="gap-4 px-4 py-3 grid grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_8rem_8rem] items-center border-b last:border-b-0"
          >
            <div className="min-w-0 gap-0.5 flex flex-col">
              <code className="font-mono truncate text-[13px] text-foreground">--{token.name}</code>
              <code className="font-mono text-xs truncate text-muted-foreground">
                {token.utility}
              </code>
            </div>
            <p className="text-sm text-muted-foreground">{token.usage}</p>
            <Swatch name={token.name} theme="light" />
            <Swatch name={token.name} theme="dark" />
          </div>
        );
      })}
    </div>
  );
}

export function ChartRamp() {
  const steps = [1, 2, 3, 4, 5, 6];

  return (
    <div className="gap-3 sm:grid-cols-2 grid">
      {(["light", "dark"] as const).map((theme) => {
        return (
          <div
            key={theme}
            className={cn(
              "flex flex-col gap-3 rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10",
              theme === "dark" && "dark",
            )}
          >
            <span className="text-xs font-medium text-muted-foreground capitalize">{theme}</span>
            <div className="h-12 flex overflow-hidden rounded-lg">
              {steps.map((step) => {
                return (
                  <span
                    key={step}
                    className="flex-1"
                    style={{ background: `var(--chart-${step})` }}
                  />
                );
              })}
            </div>
            <div className="flex">
              {steps.map((step) => {
                return (
                  <code key={step} className="font-mono flex-1 text-[11px] text-muted-foreground">
                    chart-{step}
                  </code>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Typography                                                                */
/* ------------------------------------------------------------------------ */

const typeScale = [
  {
    role: "Display",
    classes: "text-4xl font-semibold tracking-tight",
    spec: "36 / 40 · 600",
    sample: "Plan, publish, grow.",
  },
  {
    role: "Title",
    classes: "text-2xl font-semibold tracking-tight",
    spec: "24 / 32 · 600",
    sample: "Content calendar",
  },
  {
    role: "Heading",
    classes: "text-base font-semibold tracking-tight",
    spec: "16 / 24 · 600",
    sample: "Invite a teammate",
  },
  {
    role: "Body",
    classes: "text-sm",
    spec: "14 / 20 · 400",
    sample: "Your post goes out on Monday at 9:00 AM on Instagram and LinkedIn.",
  },
  {
    role: "Label",
    classes: "text-sm font-medium",
    spec: "14 / 20 · 500",
    sample: "Workspace name",
  },
  {
    role: "Description",
    classes: "text-[0.8125rem] leading-snug text-muted-foreground",
    spec: "13 / 18 · 400 · muted",
    sample: "Shown to the people you invite.",
  },
  {
    role: "Eyebrow",
    classes: "eyebrow text-muted-foreground",
    spec: "10 / 16 · 600 · uppercase",
    sample: "Scheduled this week",
  },
  {
    role: "Caption",
    classes: "text-xs text-muted-foreground",
    spec: "12 / 16 · 400 · muted",
    sample: "Edited 2 hours ago by Maya",
  },
];

export function TypeScale() {
  return (
    <div className="overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10">
      {typeScale.map((step) => {
        return (
          <div
            key={step.role}
            className="gap-6 px-5 py-4 grid grid-cols-[7rem_minmax(0,1fr)_12rem] items-baseline border-b last:border-b-0"
          >
            <span className="text-xs text-muted-foreground">{step.role}</span>
            <p className={cn("truncate", step.classes)}>{step.sample}</p>
            <div className="gap-0.5 flex flex-col text-right">
              <span className="text-xs text-foreground tabular-nums">{step.spec}</span>
              <code className="font-mono truncate text-[11px] text-muted-foreground">
                {step.classes}
              </code>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const weights = [
  {
    weight: 400,
    className: "font-normal",
    usage: "Body copy, table cells, menu items, option labels",
  },
  {
    weight: 500,
    className: "font-medium",
    usage: "Buttons, field labels, tabs, badges, table headers",
  },
  {
    weight: 600,
    className: "font-semibold",
    usage: "Titles of cards, dialogs, sheets and pages",
  },
];

export function Weights() {
  return (
    <div className="gap-3 sm:grid-cols-3 grid">
      {weights.map((item) => {
        return (
          <div
            key={item.weight}
            className="gap-4 p-5 flex flex-col rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10"
          >
            <span className={cn("text-5xl tracking-tight", item.className)}>Aa</span>
            <div className="gap-1 flex flex-col">
              <span className="text-sm font-medium">
                {item.weight}{" "}
                <code className="font-mono text-xs text-muted-foreground">{item.className}</code>
              </span>
              <span className="text-sm text-muted-foreground">{item.usage}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Radius                                                                    */
/* ------------------------------------------------------------------------ */

export function RadiusRoles() {
  const roles = [
    {
      role: "Controls",
      utility: "rounded-lg · 7px",
      usage: "Buttons, toggles, inputs, selects and date pickers",
      example: (
        <div className="gap-2 flex w-full items-center">
          <Input placeholder="Search posts" className="min-w-0 flex-1" />
          <Button>Search</Button>
        </div>
      ),
    },
    {
      role: "Surfaces",
      utility: "rounded-lg · 7px",
      usage: "Cards, alerts, dialogs and sheets",
      example: (
        <div className="h-20 p-3 shadow-xs flex w-full flex-col justify-end rounded-lg bg-card ring-1 ring-foreground/10">
          <span className="text-sm font-semibold">Weekly digest</span>
          <span className="text-xs text-muted-foreground">Every Monday</span>
        </div>
      ),
    },
    {
      role: "Panels and their items",
      utility: "rounded-lg · 7px, items rounded-sm · 4px",
      usage: "Popovers, menus and select lists; their items sit 3px in",
      example: (
        <div className="shadow-lg flex w-full flex-col rounded-lg bg-popover p-[3px] ring-1 ring-foreground/10">
          <span className="px-2 py-1.5 text-sm rounded-sm bg-muted">Duplicate</span>
          <span className="px-2 py-1.5 text-sm rounded-sm">Move to drafts</span>
        </div>
      ),
    },
    {
      role: "Pills",
      utility: "rounded-full",
      usage: "Badges, avatars, switches",
      example: (
        <div className="gap-2 flex items-center">
          <span className="h-5 px-2 text-xs font-medium inline-flex items-center rounded-full bg-primary text-primary-foreground">
            Published
          </span>
          <span className="size-8 text-xs inline-flex items-center justify-center rounded-full bg-muted">
            MK
          </span>
        </div>
      ),
    },
  ];

  return (
    <div className="gap-3 sm:grid-cols-2 grid">
      {roles.map((item) => {
        return (
          <div
            key={item.role}
            className="gap-5 p-5 flex flex-col rounded-xl bg-background ring-1 ring-foreground/10"
          >
            <div className="min-h-24 px-2 flex items-center justify-center">{item.example}</div>
            <div className="gap-1 flex flex-col">
              <span className="text-sm font-medium">{item.role}</span>
              <code className="font-mono text-xs text-muted-foreground">{item.utility}</code>
              <span className="text-sm text-muted-foreground">{item.usage}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function RadiusScale() {
  const scale = [
    ["sm", "4px"],
    ["lg", "7px"],
  ];

  return (
    <div className="gap-3 flex flex-wrap">
      {scale.map(([name, size]) => {
        return (
          <div key={name} className="gap-2 flex flex-col items-center">
            <span
              className="size-16 border-t-2 border-l-2 border-primary bg-primary/5"
              style={{ borderTopLeftRadius: `var(--radius-${name})` }}
            />
            <code className="font-mono text-xs text-foreground">rounded-{name}</code>
            <span className="text-xs text-muted-foreground tabular-nums">{size}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Elevation                                                                 */
/* ------------------------------------------------------------------------ */

export function ElevationLevels() {
  const levels = [
    {
      level: "0",
      name: "Canvas",
      classes: "bg-background",
      usage: "The page itself",
      panel: "bg-background ring-1 ring-foreground/5",
    },
    {
      level: "1",
      name: "On the page",
      classes: "bg-card shadow-xs ring-1 ring-foreground/10",
      usage: "Cards, alerts",
      panel: "bg-card shadow-xs ring-1 ring-foreground/10",
    },
    {
      level: "2",
      name: "Floating",
      classes: "bg-popover shadow-lg ring-1 ring-foreground/10",
      usage: "Popovers, menus, select lists",
      panel: "bg-popover shadow-lg ring-1 ring-foreground/10",
    },
    {
      level: "3",
      name: "Modal",
      classes: "bg-popover shadow-xl ring-1 ring-foreground/10",
      usage: "Dialogs, alert dialogs, sheets",
      panel: "bg-popover shadow-xl ring-1 ring-foreground/10",
    },
  ];

  return (
    <div className="gap-6 p-8 sm:grid-cols-4 grid rounded-xl bg-background ring-1 ring-foreground/10">
      {levels.map((item) => {
        return (
          <div key={item.level} className="gap-4 flex flex-col">
            <div
              className={cn(
                "flex h-28 items-end rounded-xl p-3 text-popover-foreground",
                item.panel,
              )}
            >
              <span className="text-3xl font-semibold tracking-tight text-muted-foreground/60 tabular-nums">
                {item.level}
              </span>
            </div>
            <div className="gap-1 flex flex-col">
              <span className="text-sm font-medium">{item.name}</span>
              <span className="text-sm text-muted-foreground">{item.usage}</span>
              <code className="font-mono leading-relaxed text-[11px] text-muted-foreground">
                {item.classes}
              </code>
            </div>
          </div>
        );
      })}
    </div>
  );
}
