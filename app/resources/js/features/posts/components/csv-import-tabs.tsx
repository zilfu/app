import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import { CircleSlashIcon, ClockIcon, type LucideIcon, TriangleAlertIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export type CsvTab = "ready" | "problems" | "skipped";

const TABS: { value: CsvTab; label: string; icon: LucideIcon }[] = [
  { value: "ready", label: "Ready", icon: ClockIcon },
  { value: "problems", label: "To fix", icon: TriangleAlertIcon },
  { value: "skipped", label: "Left out", icon: CircleSlashIcon },
];

export function CsvImportTabs({
  value,
  counts,
  onChange,
}: {
  value: CsvTab;
  counts: Record<CsvTab, number>;
  onChange: (tab: CsvTab) => void;
}) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        return onChange(next as CsvTab);
      }}
      className="min-w-0"
    >
      <TabsList aria-label="Rows of the file" className="max-w-full overflow-x-auto">
        {TABS.map((tab) => {
          const count = counts[tab.value];
          const isProblem = tab.value === "problems" && count > 0;

          return (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className={cn(
                "flex-none",
                isProblem &&
                  "text-destructive hover:not-disabled:text-destructive data-[state=active]:text-destructive",
              )}
            >
              <tab.icon />
              {tab.label}
              <span
                className={cn(
                  "rounded-full bg-foreground/7 px-1.5 text-xs tabular-nums",
                  isProblem && "bg-destructive/10",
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
