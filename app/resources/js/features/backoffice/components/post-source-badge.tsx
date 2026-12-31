import { Badge } from "@zilfu/design/badge";
import { postSource } from "../post-sources";

/** How a post was created, or how many were created that way. */
export function PostSourceBadge({ source, count }: { source: string | null; count?: number }) {
  const { label, color } = postSource(source);

  return (
    <Badge variant="secondary" className="font-normal">
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      {label}
      {count !== undefined && (
        <span className="font-mono tabular-nums">{count.toLocaleString()}</span>
      )}
    </Badge>
  );
}
