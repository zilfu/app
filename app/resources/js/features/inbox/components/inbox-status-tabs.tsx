import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import { CornerUpLeftIcon, EyeOffIcon, InboxIcon, type LucideIcon } from "lucide-react";
import type { InboxTab } from "../types";

const TABS: { value: InboxTab; label: string; icon: LucideIcon; showCount: boolean }[] = [
  { value: "unanswered", label: "Needs reply", icon: CornerUpLeftIcon, showCount: true },
  { value: "open", label: "All open", icon: InboxIcon, showCount: true },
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
    // Arrow keys only move the focus, because each change loads a page.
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
              <tab.icon />
              {tab.label}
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
