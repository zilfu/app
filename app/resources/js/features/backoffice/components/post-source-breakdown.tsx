import type { CSSProperties } from "react";
import { postSource, postSources } from "../post-sources";
import type { BackofficePostSource } from "../types";

function share(posts: number, total: number): string {
  const percent = (posts / total) * 100;

  return posts > 0 && percent < 1 ? "<1%" : `${Math.round(percent)}%`;
}

function order(source: string): number {
  const index = postSources.findIndex((candidate) => {
    return candidate.value === source;
  });

  return index === -1 ? postSources.length : index;
}

/** The posts per way of creating them, as one bar with its figures below. */
export function PostSourceBreakdown({
  sources,
  showUsers = false,
}: {
  sources: BackofficePostSource[];
  showUsers?: boolean;
}) {
  const total = sources.reduce((sum, source) => {
    return sum + source.posts;
  }, 0);

  if (total === 0) {
    return <p className="py-4 text-center text-sm text-muted-foreground">No posts to count.</p>;
  }

  const shown = sources
    .filter((source) => {
      return source.source !== "unknown" || source.posts > 0;
    })
    .toSorted((a, b) => {
      return order(a.source) - order(b.source);
    });

  return (
    <div className="flex flex-col gap-4">
      <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {shown
          .filter((source) => {
            return source.posts > 0;
          })
          .map((source) => {
            return (
              <span
                key={source.source}
                className="basis-0"
                style={{ flexGrow: source.posts, backgroundColor: postSource(source.source).color }}
              />
            );
          })}
      </div>
      <dl
        className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4 xl:grid-cols-[repeat(var(--sources),minmax(0,1fr))]"
        style={{ "--sources": shown.length } as CSSProperties}
      >
        {shown.map((source) => {
          const { label, color } = postSource(source.source);

          return (
            <div key={source.source} className="flex min-w-0 flex-col gap-1">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="truncate">{label}</span>
              </dt>
              <dd className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-xl leading-tight font-semibold">
                  {source.posts.toLocaleString()}
                </span>
                <span className="text-xs text-muted-foreground">{share(source.posts, total)}</span>
              </dd>
              {showUsers && (
                <dd className="text-xs text-muted-foreground tabular-nums">
                  {source.users.toLocaleString()} {source.users === 1 ? "user" : "users"}
                </dd>
              )}
            </div>
          );
        })}
      </dl>
    </div>
  );
}
