import { Deferred, Link } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import { addMonths, format, subMonths } from "date-fns";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutList,
  Plus,
  TableIcon,
  UploadIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { EDGE_TO_EDGE } from "@/components/data-table";
import { MultiSelectFilter, type MultiSelectOption } from "@/components/multi-select-filter";
import { PAGE_SHELL_FLUSH_SCROLLER, PAGE_SHELL_SCROLLER, PageShell } from "@/components/page-shell";
import {
  PostComposer,
  PostsCalendar,
  PostsEmpty,
  PostsFeed,
  PostsSkeleton,
  PostsSortFilter,
  PostsStatusTabs,
  PostsTable,
  useChangeView,
  useDeletePost,
  usePostFilters,
  usePostsView,
  useRetryPost,
} from "@/features/posts";
import type { SortOption, StatusTab, ViewMode } from "@/features/posts";
import { AppLayout } from "@/layouts/app-layout";
import { useCreatePostDialog } from "@/shared/hooks/use-create-post-dialog";
import { usePermissions } from "@/shared/hooks/use-permissions";
import { cn } from "@/shared/lib/utils";
import type { Account, Paginated, Post, Slot, Space } from "@/shared/types";

/** The words after the tab's count, in the title. */
const HEADLINE: Record<StatusTab, string> = {
  errors: "failed to publish",
  queue: "in the queue",
  drafts: "in drafts",
  sent: "published",
};

const BODY_LAYOUT: Record<ViewMode, string> = {
  table: EDGE_TO_EDGE,
  calendar: "px-6",
  feed: "px-6",
};

const COLUMN_LAYOUT: Record<ViewMode, string> = {
  table: "",
  calendar: "pt-2",
  feed: "mx-auto max-w-2xl pt-2",
};

interface Props {
  space: Space;
  accounts: { data: Account[] };
  filters: { tab: StatusTab; statuses: string[]; account_ids: string[]; sort: SortOption };
  counts: Record<StatusTab, number>;
  posts?: Paginated<Post>;
}

function Posts({ space, accounts, filters, counts, posts }: Props) {
  const [dialogOpen, setDialogOpen] = useCreatePostDialog();
  const [editPost, setEditPost] = useState<Post | null>(null);
  const [openedPost, setOpenedPost] = useState<Post | null>(null);
  const [pendingSlot, setPendingSlot] = useState<{ slot: Slot; date: Date } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [view, setView] = usePostsView();

  const [calendarMonth, setCalendarMonth] = useState(() => {
    return new Date();
  });

  const { deletePost } = useDeletePost(space.id);
  const { retryPost, pendingRetries } = useRetryPost(space.id);
  const { applyFilters } = usePostFilters(filters);
  const changeView = useChangeView(view, setView);
  const { canCreate, canEdit, canPublish, canDelete } = usePermissions();

  // Read the post from the list, so the dialog follows its changes. The calendar loads its
  // own posts, which the list may not have.
  const viewPost = useMemo<Post | null>(() => {
    return (
      posts?.data.find((p) => {
        return p.id === openedPost?.id;
      }) ?? openedPost
    );
  }, [openedPost, posts]);

  // While loading, the view shows its own skeleton.
  const isEmpty = view !== "calendar" && posts?.data.length === 0;

  const accountOptions = useMemo<MultiSelectOption[]>(() => {
    return accounts.data.map((a) => {
      return {
        value: String(a.id),
        label: a.display_name,
        account: { avatar: a.avatar, name: a.display_name, social: a.social },
      };
    });
  }, [accounts.data]);

  const closeCreate = (open: boolean) => {
    if (!open) {
      setDialogOpen(false);
      setPendingSlot(null);
    }
  };

  const closeSingle = (open: boolean) => {
    if (!open) {
      setEditPost(null);
      setOpenedPost(null);
    }
  };

  const handleSlotClick = (slot: Slot, date: Date) => {
    setPendingSlot({ slot, date });
    setDialogOpen(true);
  };

  const handlePlusClick = (date: Date) => {
    setPendingSlot({ slot: { id: 0, day_of_week: 0, time: "08:00:00" }, date });
    setDialogOpen(true);
  };

  const deleteFromComposer = (post: Post) => {
    void deletePost(post, {
      onSuccess: () => {
        setEditPost(null);
        setOpenedPost(null);
        setRefreshKey((key) => {
          return key + 1;
        });
      },
    });
  };

  return (
    <PageShell variant="card">
      <header className="flex shrink-0 flex-col gap-4 px-6 pt-5 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="hidden text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase md:block">
            Posts
          </h1>
          <p className="text-2xl font-semibold tracking-tight">
            {view === "calendar" ? (
              format(calendarMonth, "MMMM yyyy")
            ) : (
              <>
                <span className="tabular-nums">{counts[filters.tab] ?? 0}</span>{" "}
                <span className="text-muted-foreground">{HEADLINE[filters.tab]}</span>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {view === "calendar" ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Previous month"
                  onClick={() => {
                    return setCalendarMonth((month) => {
                      return subMonths(month, 1);
                    });
                  }}
                >
                  <ChevronLeft />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Next month"
                  onClick={() => {
                    return setCalendarMonth((month) => {
                      return addMonths(month, 1);
                    });
                  }}
                >
                  <ChevronRight />
                </Button>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  return setCalendarMonth(new Date());
                }}
              >
                Today
              </Button>
            </div>
          ) : (
            <PostsStatusTabs
              value={filters.tab}
              counts={counts}
              onChange={(tab) => {
                return applyFilters({ tab });
              }}
            />
          )}
          <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
            {/* The calendar is always sorted by date. */}
            {view !== "calendar" && (
              <PostsSortFilter
                value={filters.sort}
                tab={filters.tab}
                onChange={(sort) => {
                  return applyFilters({ sort });
                }}
              />
            )}
            <MultiSelectFilter
              options={accountOptions}
              selected={filters.account_ids}
              onChange={(account_ids) => {
                return applyFilters({ account_ids });
              }}
              allLabel="All accounts"
              noun="accounts"
            />
            <Tabs
              value={view}
              onValueChange={(value) => {
                return changeView(value as ViewMode);
              }}
            >
              <TabsList aria-label="Post view" data-tour="posts-view">
                <TabsTrigger
                  value="calendar"
                  aria-label="Calendar view"
                  title="Calendar"
                  className="px-2"
                >
                  <CalendarDays />
                </TabsTrigger>
                <TabsTrigger value="feed" aria-label="Feed view" title="Feed" className="px-2">
                  <LayoutList />
                </TabsTrigger>
                <TabsTrigger value="table" aria-label="Table view" title="Table" className="px-2">
                  <TableIcon />
                </TabsTrigger>
              </TabsList>
            </Tabs>
            {canCreate && (
              <Button variant="outline" asChild>
                <Link href="/posts/import">
                  <UploadIcon className="size-3.5" />
                  Import
                </Link>
              </Button>
            )}
            {canCreate && (
              <Button
                onClick={() => {
                  return setDialogOpen(true);
                }}
              >
                <Plus className="size-3.5" />
                New post
              </Button>
            )}
          </div>
        </div>
      </header>

      {/** The only scroll area of the page, which each view sticks its headers to. */}
      <div
        className={cn(
          view === "feed" && !isEmpty ? PAGE_SHELL_SCROLLER : PAGE_SHELL_FLUSH_SCROLLER,
          "flex flex-col",
          !isEmpty && BODY_LAYOUT[view],
        )}
      >
        <div
          className={cn(
            "flex w-full min-w-0 flex-1 flex-col gap-6 pb-6",
            isEmpty ? "px-6 pt-2" : COLUMN_LAYOUT[view],
          )}
        >
          {view === "calendar" ? (
            <PostsCalendar
              space={space}
              currentMonth={calendarMonth}
              // The calendar shows every status, whatever the tab was.
              filters={{ statuses: [], account_ids: filters.account_ids }}
              refreshKey={refreshKey}
              canCreate={canCreate}
              canEdit={canEdit}
              onEdit={setEditPost}
              onView={setOpenedPost}
              onSlotClick={handleSlotClick}
              onPlusClick={handlePlusClick}
            />
          ) : (
            <Deferred
              data="posts"
              fallback={
                <div className={cn(view === "table" && "px-6")}>
                  <PostsSkeleton />
                </div>
              }
            >
              {isEmpty ? (
                <PostsEmpty
                  tab={filters.tab}
                  className="flex-1"
                  onCreate={
                    canCreate
                      ? () => {
                          return setDialogOpen(true);
                        }
                      : undefined
                  }
                />
              ) : view === "feed" ? (
                <PostsFeed
                  posts={posts as Paginated<Post>}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  canPublish={canPublish}
                  onEdit={(post) => {
                    return setEditPost(post);
                  }}
                  onView={(post) => {
                    return setOpenedPost(post);
                  }}
                  onDelete={deletePost}
                  onRetry={retryPost}
                  pendingRetries={pendingRetries}
                />
              ) : (
                <PostsTable
                  posts={posts as Paginated<Post>}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  canPublish={canPublish}
                  onEdit={(post) => {
                    return setEditPost(post);
                  }}
                  onView={(post) => {
                    return setOpenedPost(post);
                  }}
                  onDelete={deletePost}
                  onRetry={retryPost}
                  pendingRetries={pendingRetries}
                />
              )}
            </Deferred>
          )}
        </div>
      </div>
      <PostComposer
        intent="create"
        open={dialogOpen}
        onOpenChange={closeCreate}
        space={space}
        accounts={accounts.data}
        initialSlot={pendingSlot}
        canPublish={canPublish}
        onSuccess={() => {
          return setRefreshKey((k) => {
            return k + 1;
          });
        }}
      />

      <PostComposer
        intent="edit"
        open={editPost !== null || openedPost !== null}
        onOpenChange={closeSingle}
        space={space}
        post={editPost ?? viewPost}
        canPublish={canPublish}
        canDelete={canDelete}
        onDelete={deleteFromComposer}
        readOnly={editPost === null}
        onSuccess={() => {
          return setRefreshKey((k) => {
            return k + 1;
          });
        }}
      />
    </PageShell>
  );
}

Posts.layout = (page: React.ReactNode) => {
  return <AppLayout title="Posts">{page}</AppLayout>;
};

export default Posts;
