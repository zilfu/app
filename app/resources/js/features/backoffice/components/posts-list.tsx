import { Link } from "@inertiajs/react";
import { Badge } from "@zilfu/design/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { AccountAvatar } from "@/components/account-avatar";
import { DATA_TABLE_HEADER_CLASS } from "@/components/data-table";
import { formatCalendarDateTime } from "@/shared/lib/dates";
import type { BackofficeRecentPost } from "../types";
import { SECTION_TABLE_CLASS } from "./detail-section";
import { PostSourceBadge } from "./post-source-badge";

const ERROR = 2;
const PUBLISHED = 1;

/** The posts, with the error of each failed one. */
export function PostsList({
  posts,
  showAuthor = false,
}: {
  posts: BackofficeRecentPost[];
  showAuthor?: boolean;
}) {
  return (
    <Table className={SECTION_TABLE_CLASS}>
      <TableHeader className={DATA_TABLE_HEADER_CLASS}>
        <TableRow>
          <TableHead className="w-10" />
          <TableHead>Post</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Created with</TableHead>
          {showAuthor && <TableHead>Author</TableHead>}
          <TableHead className="text-right">Date and space</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {posts.map((post) => {
          return (
            <TableRow key={post.id}>
              <TableCell>
                {post.account && (
                  <AccountAvatar
                    social={post.account.social}
                    src={post.account.avatar}
                    name={post.account.display_name}
                    size="xs"
                    announceNetwork
                  />
                )}
              </TableCell>
              <TableCell className="w-full max-w-0 min-w-48">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm" title={post.excerpt}>
                    {post.excerpt || <span className="text-muted-foreground">No caption</span>}
                  </span>
                  {post.error && (
                    <span
                      className="line-clamp-2 text-xs whitespace-normal text-destructive"
                      title={post.error}
                    >
                      {post.error}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <Badge
                  variant={
                    post.status === ERROR
                      ? "destructive"
                      : post.status === PUBLISHED
                        ? "secondary"
                        : "outline"
                  }
                  className="font-normal"
                >
                  {post.status_label}
                </Badge>
              </TableCell>
              <TableCell>
                <PostSourceBadge source={post.created_with} />
              </TableCell>
              {showAuthor && (
                <TableCell className="text-sm">
                  {post.author ? (
                    <Link href={`/backoffice/users/${post.author.id}`} className="hover:underline">
                      {post.author.name}
                    </Link>
                  ) : (
                    "—"
                  )}
                </TableCell>
              )}
              <TableCell className="text-right text-sm whitespace-nowrap">
                {formatCalendarDateTime(post.date)}
                {post.space && (
                  <Link
                    href={`/backoffice/spaces/${post.space.id}`}
                    className="block text-xs text-muted-foreground hover:underline"
                  >
                    {post.space.name}
                  </Link>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
