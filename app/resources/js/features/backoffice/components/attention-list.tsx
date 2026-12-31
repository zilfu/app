import { CircleAlertIcon, TriangleAlertIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import type { AttentionItem } from "../domain/attention";

/** The problems of this record, each with a link to its tab. */
export function AttentionList({
  items,
  onOpen,
}: {
  items: AttentionItem[];
  onOpen: (tab: string) => void;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-label="Needs attention" className="flex flex-col gap-1.5">
      {items.map((item) => {
        const Icon = item.tone === "destructive" ? CircleAlertIcon : TriangleAlertIcon;

        return (
          <button
            key={item.text}
            type="button"
            onClick={() => {
              return onOpen(item.tab);
            }}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-4 py-2.5 text-left text-sm transition-colors",
              item.tone === "destructive"
                ? "border-destructive/25 bg-[color-mix(in_oklch,var(--destructive)_7%,var(--card))] text-destructive hover:bg-[color-mix(in_oklch,var(--destructive)_12%,var(--card))]"
                : "border-amber-500/30 bg-[color-mix(in_oklch,var(--color-amber-500)_8%,var(--card))] text-amber-700 hover:bg-[color-mix(in_oklch,var(--color-amber-500)_14%,var(--card))] dark:text-amber-400",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {item.text}
          </button>
        );
      })}
    </section>
  );
}
