import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import { CheckCircle2Icon, Clock3Icon, RotateCcwIcon, type LucideIcon } from "lucide-react";
import type { ApprovalTab } from "../types";

const TABS: { value: ApprovalTab; label: string; icon: LucideIcon }[] = [
  { value: "waiting", label: "Waiting", icon: Clock3Icon },
  { value: "changes_requested", label: "Sent back", icon: RotateCcwIcon },
  { value: "approved", label: "Approved", icon: CheckCircle2Icon },
];

export function ApprovalStatusTabs({
  value,
  counts,
  onChange,
}: {
  value: ApprovalTab;
  counts: Record<ApprovalTab, number>;
  onChange: (tab: ApprovalTab) => void;
}) {
  return (
    // Manual activation: each change is a page visit, so arrow keys only move focus.
    <Tabs
      value={value}
      onValueChange={(next) => {
        return onChange(next as ApprovalTab);
      }}
      activationMode="manual"
      className="min-w-0"
    >
      <TabsList aria-label="Approval status" className="max-w-full overflow-x-auto">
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
              <span className="rounded-full bg-foreground/7 px-1.5 text-xs tabular-nums">
                {counts[tab.value] ?? 0}
              </span>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
