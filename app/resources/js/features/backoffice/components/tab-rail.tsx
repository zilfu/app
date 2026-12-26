import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import type { LucideIcon } from "lucide-react";

export type TabRailItem<T extends string> = {
  value: T;
  label: string;
  icon: LucideIcon;
  count?: number;
  /** Whether the tab has a problem to look at. */
  alert?: boolean;
};

/** The tabs, with an icon, a count and an alert each. */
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
  size?: "sm" | "default" | "lg";
}) {
  return (
    // Arrow keys only move the focus, because each change may load a page.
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
