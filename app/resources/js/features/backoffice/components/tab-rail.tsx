import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import type { LucideIcon } from "lucide-react";

export type TabRailItem<T extends string> = {
  value: T;
  label: string;
  icon: LucideIcon;
  /** Shown as a pill after the label. */
  count?: number;
  /** Marks a tab holding something in the attention list. */
  alert?: boolean;
};

/** The design system tab bar, with an icon, count pill and alert dot per tab. */
export function TabRail<T extends string>({
  items,
  value,
  onChange,
  label,
  size = "default",
}: {
  items: TabRailItem<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** Match the buttons beside the bar; the app's toolbars use the default. */
  size?: "sm" | "default" | "lg";
}) {
  return (
    // Manual activation: callers may visit a page per change, so arrow keys only move focus.
    <Tabs
      value={value}
      onValueChange={(next) => {
        return onChange(next as T);
      }}
      activationMode="manual"
      className="min-w-0"
    >
      <TabsList size={size} aria-label={label} className="max-w-full overflow-x-auto">
        {items.map((tab) => {
          return (
            <TabsTrigger key={tab.value} value={tab.value} className="flex-none">
              <tab.icon />
              {tab.label}
              {tab.count !== undefined && (
                <span className="rounded-full bg-foreground/7 px-1.5 text-xs tabular-nums">
                  {tab.count}
                </span>
              )}
              {tab.alert && (
                <span
                  aria-label="Needs attention"
                  className="size-1.5 rounded-full bg-destructive"
                />
              )}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
