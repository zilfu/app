import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import { ClockIcon, FilePenIcon, type LucideIcon, SendIcon, TriangleAlertIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import type { StatusTab } from "../types";

const STATUS_TABS: { value: StatusTab; label: string; icon: LucideIcon }[] = [
  { value: "errors", label: "Errors", icon: TriangleAlertIcon },
  { value: "queue", label: "Queue", icon: ClockIcon },
  { value: "drafts", label: "Drafts", icon: FilePenIcon },
  { value: "sent", label: "Published", icon: SendIcon },
];

export function PostsStatusTabs({
  value,
  counts,
  onChange,
}: {
  value: StatusTab;
  counts: Record<StatusTab, number>;
  onChange: (tab: StatusTab) => void;
}) {
  return (
    // Arrow keys only move the focus, because each change loads a page.
    <Tabs
      value={value}
      onValueChange={(next) => {
        return onChange(next as StatusTab);
      }}
      activationMode="manual"
      className="min-w-0"
    >
      <TabsList aria-label="Post status" className="max-w-full overflow-x-auto">
        {STATUS_TABS.map((tab) => {
          const active = value === tab.value;
          const count = counts[tab.value];
          const isErrors = tab.value === "errors";

          // Only shown while there are errors, or while it is open.
          if (isErrors && count === 0 && !active) {
            return null;
          }

          return (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex-none",
                isErrors &&
                  "text-destructive hover:not-disabled:text-destructive data-[state=active]:text-destructive",
              )}
            >
              <tab.icon />
              {tab.label}
              <span
                className={cn(
                  "rounded-full bg-foreground/7 px-1.5 text-xs tabular-nums",
                  isErrors && "bg-destructive/10",
                )}
              >
                {count}
              </span>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
