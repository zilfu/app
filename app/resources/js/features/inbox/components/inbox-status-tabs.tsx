import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import { CornerUpLeftIcon, EyeOffIcon, InboxIcon, type LucideIcon } from "lucide-react";
import type { InboxTab } from "../types";

const TABS: { value: InboxTab; label: string; icon: LucideIcon; showCount: boolean }[] = [
  { value: "unanswered", label: "Needs reply", icon: CornerUpLeftIcon, showCount: true },
  { value: "open", label: "All open", icon: InboxIcon, showCount: true },
  // No count: this is a pile you are done with, not a workload. Its size is not
  // a number anyone acts on, and it only competed with the two that are.
  { value: "archived", label: "Ignored", icon: EyeOffIcon, showCount: false },
];

export function InboxStatusTabs({
  value,
  counts,
  onChange,
}: {
  value: InboxTab;
  counts: Record<string, number>;
  onChange: (tab: InboxTab) => void;
}) {
  return (
    // Manual activation: each change is a page visit, so arrow keys only move focus.
    <Tabs
      value={value}
      onValueChange={(next) => {
        return onChange(next as InboxTab);
      }}
      activationMode="manual"
      className="min-w-0"
    >
      <TabsList aria-label="Conversation status" className="max-w-full overflow-x-auto">
        {TABS.map((tab) => {
          const active = value === tab.value;

          return (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              aria-current={active ? "page" : undefined}
              className="flex-none"
            >
              <tab.icon className="size-3.5" />
              {tab.label}
              {/* Where a tab counts at all it renders 0 too: a bare label on a
                  counted tab reads as "unknown", not "zero". */}
              {tab.showCount && (
                <span className="rounded-full bg-foreground/7 px-1.5 text-xs tabular-nums">
                  {counts[tab.value] ?? 0}
                </span>
              )}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
