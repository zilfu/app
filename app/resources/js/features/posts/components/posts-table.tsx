import { router } from "@inertiajs/react";
import { Badge } from "@zilfu/design/badge";
import { Button } from "@zilfu/design/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { ExternalLinkIcon, EyeIcon, PencilIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import { AccountAvatar } from "@/components/account-avatar";
import {
  DATA_TABLE_CLASS,
  DATA_TABLE_HEADER_CLASS,
  TablePagination,
} from "@/components/data-table";
import { formatCalendarDateTime } from "@/shared/lib/dates";
import { isStory, livePermalink } from "@/shared/lib/stories";
import { cn } from "@/shared/lib/utils";
import type { Paginated, Post } from "@/shared/types";
import { isImported } from "../domain/post-import";
import {
  DELETABLE_STATUSES,
  EDITABLE_STATUSES,
  RETRYABLE_STATUSES,
  VIEWABLE_STATUSES,
  statusLabel,
  statusVariant,
} from "../domain/post-status";

/**
 * Go to another page of the table.
 *
 * `posts` is a scroll prop, so without `reset` the page would be added to the current
 * one. `Link` has no `reset`.
 */
function goToPage(url: string): void {
  router.visit(url, {
    only: ["posts"],
    reset: ["posts"],
    preserveState: true,
    preserveScroll: false,
  });
}

function PostsTable({
  posts,
  canEdit,
  canDelete,
  canPublish,
  onEdit,
  onView,
  onDelete,
  onRetry,
  pendingRetries,
}: {
  posts: Paginated<Post>;
  canEdit: boolean;
  canDelete: boolean;
  canPublish: boolean;
  onEdit: (post: Post) => void;
  onView: (post: Post) => void;
  onDelete: (post: Post) => void;
  onRetry: (post: Post) => void;
  pendingRetries: Set<number>;
}) {
  const { prev: prevPage, next: nextPage } = posts.links;

  return (
    <div className="min-w-0">
      {/** Scrolls on its own, because a wide table would break the page's layout. */}
      <Table className={cn("min-w-[56rem]", DATA_TABLE_CLASS)}>
        <TableHeader className={DATA_TABLE_HEADER_CLASS}>
          <TableRow>
            <TableHead className="w-20">Social</TableHead>
            <TableHead>Content</TableHead>
            <TableHead className="w-24">Type</TableHead>
            <TableHead className="w-32">Status</TableHead>
            <TableHead className="w-44">Scheduled at</TableHead>
            <TableHead className="w-44">Published at</TableHead>
            <TableHead className="w-40 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {posts.data.map((post) => {
            const status = String(post.status);
            const label = statusLabel[status] ?? status;
            const variant = statusVariant[label.toLowerCase()] ?? "secondary";
            const editable = canEdit && EDITABLE_STATUSES.has(status);
            const viewable = VIEWABLE_STATUSES.has(status) || Boolean(post.review);
            const deletable = canDelete && DELETABLE_STATUSES.has(status);

            const canRetry =
              canPublish && RETRYABLE_STATUSES.has(status) && post.account?.disconnected_at == null;

            const isRetrying = pendingRetries.has(post.id);
            const permalink = livePermalink(post);

            return (
              <TableRow key={post.id}>
                <TableCell>
                  <AccountAvatar
                    social={post.account?.social}
                    src={post.account?.avatar}
                    name={post.account?.display_name}
                    size="xs"
                    announceNetwork
                  />
                </TableCell>
                <TableCell className="truncate" title={post.content ?? undefined}>
                  {post.content ?? ""}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground capitalize">
                  {isStory(post) ? "story" : (post.type ?? "text")}
                </TableCell>
                <TableCell>
                  <Badge variant={variant}>{label}</Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {post.scheduled_at == null && isImported(post) ? (
                    <Badge variant="secondary" className="shrink-0 text-2xs">
                      Imported
                    </Badge>
                  ) : (
                    formatCalendarDateTime(post.scheduled_at)
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatCalendarDateTime(post.published_at)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    {viewable && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="View"
                        onClick={() => {
                          return onView(post);
                        }}
                      >
                        <EyeIcon />
                      </Button>
                    )}
                    {editable && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Edit"
                        onClick={() => {
                          return onEdit(post);
                        }}
                      >
                        <PencilIcon />
                      </Button>
                    )}
                    {deletable && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Delete"
                        onClick={() => {
                          return onDelete(post);
                        }}
                      >
                        <Trash2Icon />
                      </Button>
                    )}
                    {canRetry && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Retry"
                        disabled={isRetrying}
                        onClick={() => {
                          return onRetry(post);
                        }}
                      >
                        <RotateCcwIcon className={cn(isRetrying && "animate-spin")} />
                      </Button>
                    )}
                    {permalink && (
                      <Button variant="ghost" size="icon-sm" asChild>
                        <a
                          href={permalink}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open on the platform"
                        >
                          <ExternalLinkIcon />
                        </a>
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <TablePagination
        page={posts.meta.current_page}
        lastPage={posts.meta.last_page}
        onPage={(page) => {
          const url = page < posts.meta.current_page ? prevPage : nextPage;

          if (url) {
            goToPage(url);
          }
        }}
      />
    </div>
  );
}

export { PostsTable };
