import { Badge } from "@zilfu/design/badge";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

/** People in rows, with a line between them. */
export function TeamList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul
      aria-label={label}
      className="@container divide-y overflow-hidden rounded-xl border bg-card"
    >
      {children}
    </ul>
  );
}

export function TeamListRow({
  avatar,
  title,
  subtitle,
  badge,
  role,
  access,
  selected = false,
  onSelect,
}: {
  avatar: ReactNode;
  title: string;
  subtitle: ReactNode;
  badge?: string;
  role: string;
  /** The workspaces the person can open. */
  access?: string;
  selected?: boolean;
  /** Left out for a person who can't be changed. */
  onSelect?: () => void;
}) {
  const content = (
    <>
      {avatar}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{title}</span>
          {badge && <Badge variant="outline">{badge}</Badge>}
        </span>
        <span className="truncate text-[0.8125rem] text-muted-foreground">{subtitle}</span>
      </span>
      <span className="flex max-w-[42%] shrink-0 flex-col items-end text-right @xl:w-[46%] @xl:max-w-none @xl:flex-row @xl:items-center @xl:gap-4 @xl:text-left">
        <span className="text-sm @xl:w-24 @xl:shrink-0">{role}</span>
        {access && (
          <span className="max-w-full truncate text-[0.8125rem] text-muted-foreground @xl:text-sm">
            {access}
          </span>
        )}
      </span>
    </>
  );

  const className = "flex min-h-17 w-full items-center gap-3.5 px-4 py-2.5 text-left";

  return (
    <li>
      {onSelect ? (
        <button
          type="button"
          aria-current={selected || undefined}
          onClick={onSelect}
          className={cn(
            className,
            "cursor-pointer transition-colors outline-none focus-visible:shadow-[var(--focus-in)]",
            selected ? "bg-primary/5" : "hover:bg-muted/50",
          )}
        >
          {content}
        </button>
      ) : (
        <div className={className}>{content}</div>
      )}
    </li>
  );
}
