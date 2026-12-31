import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { DetailSection } from "./detail-section";

export type Fact = { label: string; value: ReactNode };

/** A list of facts, each with a label. With a title, it is a card of its own. */
export function FactList({ title, facts }: { title?: string; facts: Fact[] }) {
  const list = (
    <dl className={cn("flex flex-col", title ? "divide-y px-5 py-1" : "gap-3")}>
      {facts.map((fact) => {
        return (
          <div key={fact.label} className={cn("flex flex-col gap-0.5", title && "py-2.5")}>
            <dt className="text-xs text-muted-foreground">{fact.label}</dt>
            <dd className="min-w-0 text-sm break-words">{fact.value}</dd>
          </div>
        );
      })}
    </dl>
  );

  return title ? <DetailSection title={title}>{list}</DetailSection> : list;
}
