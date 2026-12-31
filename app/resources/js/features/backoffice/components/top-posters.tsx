import { Link } from "@inertiajs/react";
import { Card, CardContent } from "@zilfu/design/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { cn } from "@/shared/lib/utils";
import { useSocials } from "@/shared/platforms/use-socials";
import type { BackofficePosters } from "../types";
import { PostSourceBadge } from "./post-source-badge";

/** The people with the most posts, for the current status filter. */
export function TopPosters({ posters }: { posters: BackofficePosters }) {
  const { socials } = useSocials();
  const busiest = posters.top[0]?.posts ?? 0;

  return (
    <section aria-label="Users who posted">
      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="eyebrow text-muted-foreground">Top posters</span>
            <span className="flex items-baseline gap-2">
              <span className="font-mono text-3xl leading-none font-semibold">
                {posters.total.toLocaleString()}
              </span>
              <span className="text-xs text-muted-foreground">
                {posters.total === 1 ? "user" : "users"} posting
                {posters.top.length < posters.total && `, busiest ${posters.top.length} shown`}
              </span>
            </span>
          </div>

          {posters.top.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No one posted in this range.
            </p>
          ) : (
            <Table className="[&_td]:py-2 [&_td:first-child]:pl-0 [&_th:first-child]:pl-0 [&_thead_tr]:hover:bg-transparent">
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Platforms</TableHead>
                  <TableHead>Created with</TableHead>
                  <TableHead className="w-48">Posts</TableHead>
                  <TableHead className="text-right">Published</TableHead>
                  <TableHead className="text-right">Error</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posters.top.map((poster) => {
                  return (
                    <TableRow key={poster.id}>
                      <TableCell>
                        <Link
                          href={`/backoffice/users/${poster.id}`}
                          className="flex min-w-0 flex-col hover:underline"
                        >
                          <span className="truncate font-medium">
                            {poster.name ?? `User #${poster.id}`}
                          </span>
                          {poster.email && (
                            <span className="truncate text-xs text-muted-foreground">
                              {poster.email}
                            </span>
                          )}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1.5">
                          {poster.socials.map((id) => {
                            const social = socials.find((platform) => {
                              return platform.id === id;
                            });

                            return social ? (
                              <social.icon
                                key={id}
                                aria-label={social.name}
                                className={cn("size-4 shrink-0", social.color)}
                              />
                            ) : (
                              <span key={id} className="text-xs uppercase">
                                {id.charAt(0)}
                              </span>
                            );
                          })}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="flex flex-wrap items-center gap-1.5">
                          {poster.sources.map((source) => {
                            return (
                              <PostSourceBadge
                                key={source.source}
                                source={source.source}
                                count={source.posts}
                              />
                            );
                          })}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <span className="w-10 font-mono tabular-nums">
                            {poster.posts.toLocaleString()}
                          </span>
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <span
                              className="block h-full rounded-full bg-[var(--chart-3)]"
                              style={{ width: `${(poster.posts / busiest) * 100}%` }}
                            />
                          </span>
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {poster.published.toLocaleString()}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-mono tabular-nums",
                          poster.failed > 0 ? "text-destructive" : "text-muted-foreground",
                        )}
                      >
                        {poster.failed.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
