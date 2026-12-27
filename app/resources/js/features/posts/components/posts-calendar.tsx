import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type CollisionDetection,
} from "@dnd-kit/core";
import { Button } from "@zilfu/design/button";
import { Skeleton } from "@zilfu/design/skeleton";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isBefore,
  startOfDay,
  getDay,
} from "date-fns";
import {
  ChevronDown,
  ChevronUp,
  CircleDashedIcon,
  Clock,
  Plus,
  TriangleAlertIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { $fetch } from "@/shared/lib/api";
import { isStory } from "@/shared/lib/stories";
import { cn } from "@/shared/lib/utils";
import { platformNetworkName } from "@/shared/platforms/registry";
import { useSocials } from "@/shared/platforms/use-socials";
import type { Paginated, Post, Slot, Space } from "@/shared/types";
import { EDITABLE_STATUSES, VIEWABLE_STATUSES, statusLabel } from "../domain/post-status";

function jsToDbDow(d: number): number {
  return d === 0 ? 7 : d;
}

function buildDateMap(posts: Post[]): Map<string, Post[]> {
  const map = new Map<string, Post[]>();

  for (const post of posts) {
    const iso = post.scheduled_at ?? post.published_at;

    if (!iso) {
      continue;
    }

    const key = format(new Date(iso), "yyyy-MM-dd");
    const existing = map.get(key) ?? [];

    existing.push(post);
    map.set(key, existing);
  }

  for (const dayPosts of map.values()) {
    dayPosts.sort((a, b) => {
      const aTime = new Date(a.scheduled_at ?? a.published_at!).getTime();
      const bTime = new Date(b.scheduled_at ?? b.published_at!).getTime();

      return aTime - bTime || a.id - b.id;
    });
  }

  return map;
}

function buildSlotsByDow(slots: Slot[]): Map<number, Slot[]> {
  const map = new Map<number, Slot[]>();

  for (const slot of slots) {
    const existing = map.get(slot.day_of_week) ?? [];

    existing.push(slot);
    map.set(slot.day_of_week, existing);
  }

  return map;
}

function isSlotOccupied(slot: Slot, dayKey: string, posts: Post[]): boolean {
  const slotTime = slot.time.slice(0, 5); // "HH:mm"

  for (const post of posts) {
    const iso = post.scheduled_at ?? post.published_at;

    if (!iso) {
      continue;
    }

    const postDate = new Date(iso);

    if (format(postDate, "yyyy-MM-dd") !== dayKey) {
      continue;
    }

    if (format(postDate, "HH:mm") === slotTime) {
      return true;
    }
  }

  return false;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Only the border shows the status, to keep busy days readable.
const STATUS_STYLE: Record<string, string> = {
  published: "border-l-emerald-500",
  scheduled: "border-l-blue-500",
  draft: "border-l-muted-foreground",
  processing: "border-l-amber-500",
  error: "border-l-destructive",
};

const calendarCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);

  return pointerCollisions.length > 0 ? pointerCollisions : rectIntersection(args);
};

function scheduledAtOnDay(scheduledAt: string | null, day: Date): Date | null {
  if (!scheduledAt) {
    return null;
  }

  const original = new Date(scheduledAt);

  if (Number.isNaN(original.getTime())) {
    return null;
  }

  const next = new Date(day);

  next.setHours(
    original.getHours(),
    original.getMinutes(),
    original.getSeconds(),
    original.getMilliseconds(),
  );

  return next;
}

/**
 * A post in the calendar.
 *
 * It names the account, because a space can have several on one network.
 */
function CalendarPostContent({ post }: { post: Post }) {
  const story = isStory(post);
  const status = String(post.status);
  const { socials } = useSocials();
  const account = post.account;

  const social = socials.find((s) => {
    return s.id === account?.social;
  });

  const Icon = social?.icon;
  const iso = post.scheduled_at ?? post.published_at;

  return (
    <>
      <span className="flex min-w-0 items-center gap-1 text-xs leading-4">
        {story && <CircleDashedIcon className="size-3 shrink-0" aria-hidden />}
        {story && post.content && <span className="sr-only">Story:</span>}
        <span className="truncate">{post.content || (story ? "Story" : "No content")}</span>
      </span>
      <span className="flex min-w-0 items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="flex min-w-0 items-center gap-1.5">
          {status === "2" && (
            <TriangleAlertIcon className="size-3 shrink-0 text-destructive" aria-hidden />
          )}
          {account && (
            <>
              {Icon && <Icon className={cn("hidden size-3.5 shrink-0 sm:block", social?.color)} />}
              <span className="truncate">{account.display_name}</span>
              <span className="sr-only">on {platformNetworkName(account.social)}</span>
            </>
          )}
        </span>
        {iso && (
          <span className="shrink-0 font-medium tabular-nums">
            {format(new Date(iso), "HH:mm")}
          </span>
        )}
      </span>
    </>
  );
}

/** Determine if the post can be edited. */
export function isPostEditable(post: Pick<Post, "status">, canEdit: boolean): boolean {
  return canEdit && EDITABLE_STATUSES.has(String(post.status));
}

/**
 * Determine if the post can be moved to another day.
 *
 * A post on a past day can still be opened.
 */
export function isPostDraggable(
  post: Pick<Post, "status" | "scheduled_at">,
  { canEdit, inPast, moving }: { canEdit: boolean; inPast: boolean; moving: boolean },
): boolean {
  return isPostEditable(post, canEdit) && !inPast && post.scheduled_at !== null && !moving;
}

function CalendarPostCard({
  post,
  canEdit,
  inPast,
  moving,
  onEdit,
  onView,
}: {
  post: Post;
  canEdit: boolean;
  inPast: boolean;
  moving: boolean;
  onEdit: (post: Post) => void;
  onView: (post: Post) => void;
}) {
  const status = String(post.status);
  const label = statusLabel[status] ?? status;
  const styleKey = label.toLowerCase();
  const editable = isPostEditable(post, canEdit);
  const draggable = isPostDraggable(post, { canEdit, inPast, moving });
  const open = editable ? onEdit : VIEWABLE_STATUSES.has(status) ? onView : undefined;

  const { attributes, isDragging, listeners, setNodeRef } = useDraggable({
    id: `calendar-post:${post.id}`,
    data: { postId: post.id },
    disabled: !draggable,
  });

  /** dnd-kit marks posts that can't be dragged as disabled, but they can still be opened. */
  const dragProps = draggable ? { ...attributes, ...listeners } : {};

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={
        open &&
        (() => {
          return open(post);
        })
      }
      className={cn(
        "flex w-full flex-col items-stretch gap-1 rounded-sm border-l-3 bg-card px-1.5 py-1 text-left text-xs ring-1 ring-border/60",
        STATUS_STYLE[styleKey] ?? STATUS_STYLE.draft,
        open && "hover:brightness-95 cursor-pointer",
        draggable && "cursor-grab touch-none active:cursor-grabbing",
        (isDragging || moving) && "opacity-40",
      )}
      {...dragProps}
    >
      <CalendarPostContent post={post} />
    </button>
  );
}

function CalendarPostDragPreview({ post }: { post: Post }) {
  const status = String(post.status);
  const label = statusLabel[status] ?? status;

  return (
    <div
      className={cn(
        "flex w-56 cursor-grabbing flex-col items-stretch gap-1 rounded-sm border-l-3 px-1.5 py-1 text-left text-xs shadow-xl ring-1 ring-border",
        STATUS_STYLE[label.toLowerCase()] ?? STATUS_STYLE.draft,
      )}
    >
      <CalendarPostContent post={post} />
    </div>
  );
}

function SlotIndicator({ slot, onClick }: { slot: Slot; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-1 rounded-sm border border-dashed px-1.5 py-0.5 text-xs",
        "border-muted-foreground/30 text-muted-foreground/60 hover:border-primary/50 hover:text-primary cursor-pointer",
      )}
    >
      <Clock className="hidden h-3 w-3 shrink-0 sm:block" />
      <span>{slot.time.slice(0, 5)}</span>
    </button>
  );
}

function DayCell({
  day,
  posts,
  slots,
  allPosts,
  canCreate,
  canEdit,
  movingPostIds,
  onEdit,
  onView,
  onSlotClick,
  onPlusClick,
}: {
  day: Date;
  posts: Post[];
  slots: Slot[];
  allPosts: Post[];
  canCreate: boolean;
  canEdit: boolean;
  movingPostIds: Set<number>;
  onEdit: (post: Post) => void;
  onView: (post: Post) => void;
  onSlotClick: (slot: Slot, date: Date) => void;
  onPlusClick: (date: Date) => void;
}) {
  const now = new Date();
  const isPastDay = isBefore(day, startOfDay(now));
  const dayKey = format(day, "yyyy-MM-dd");

  const { isOver, setNodeRef } = useDroppable({
    id: `calendar-day:${dayKey}`,
    data: { dayMs: day.getTime() },
    disabled: isPastDay,
  });

  // Hide the slots that have passed.
  const availableSlots = slots.filter((slot) => {
    if (isSlotOccupied(slot, dayKey, allPosts)) {
      return false;
    }

    const [hours, minutes] = slot.time.split(":").map(Number);
    const slotDate = new Date(day);

    slotDate.setHours(hours, minutes, 0, 0);

    return slotDate >= now;
  });

  /** Whether to show every post of the day, instead of the first six. */
  const [expanded, setExpanded] = useState(false);
  const maxVisible = expanded ? Infinity : 6;
  const totalItems = posts.length + availableSlots.length;
  const overflow = totalItems - maxVisible;

  /**
   * A click on the empty part of a day opens the composer.
   *
   * The day has no button role, because the add button does the same.
   */
  const composeOnBareSpace =
    canCreate && !isPastDay
      ? (event: React.MouseEvent<HTMLDivElement>) => {
          if ((event.target as HTMLElement).closest("button, a")) {
            return;
          }

          onPlusClick(day);
        }
      : undefined;

  return (
    <div
      ref={setNodeRef}
      onClick={composeOnBareSpace}
      className={cn(
        "group relative min-h-32 min-w-0 overflow-hidden rounded-sm border bg-background/30 p-1 transition-[background-color,box-shadow]",
        composeOnBareSpace && "cursor-pointer",
        isPastDay &&
          "bg-muted/30 text-muted-foreground/50 [background-image:repeating-linear-gradient(45deg,var(--color-border)_0px,var(--color-border)_1px,transparent_1px,transparent_8px)]",
        isOver && !isPastDay && "bg-primary/5 ring-2 ring-primary/70",
      )}
    >
      <div className="mb-1 flex items-center justify-between">
        <span className="inline-flex size-6 items-center justify-center text-xs font-medium">
          {format(day, "d")}
        </span>
        {canCreate && !isPastDay && (
          <Button
            size="icon-sm"
            className="cursor-pointer opacity-0 transition-opacity group-hover:opacity-100"
            onClick={() => {
              return onPlusClick(day);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      {/* Explains why there is no add button. Left out when the day has posts, which it
          would cover. */}
      {canCreate && isPastDay && posts.length === 0 && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground/60 opacity-0 transition-opacity group-hover:opacity-100">
          Date has passed
        </span>
      )}
      <div className="flex flex-col gap-0.5">
        {posts.slice(0, maxVisible).map((post) => {
          return (
            <CalendarPostCard
              key={post.id}
              post={post}
              canEdit={canEdit}
              inPast={isPastDay}
              moving={movingPostIds.has(post.id)}
              onEdit={onEdit}
              onView={onView}
            />
          );
        })}
        {posts.length < maxVisible &&
          availableSlots.slice(0, maxVisible - posts.length).map((slot) => {
            return (
              <SlotIndicator
                key={slot.id}
                slot={slot}
                onClick={() => {
                  return onSlotClick(slot, day);
                }}
              />
            );
          })}
        {(overflow > 0 || expanded) && (
          // A button, so that the click doesn't open the composer.
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={expanded}
            className="mt-0.5 w-full"
            onClick={() => {
              return setExpanded((open) => {
                return !open;
              });
            }}
          >
            {expanded ? "Show less" : `+${overflow} more`}
            {expanded ? (
              <ChevronUp data-icon="inline-end" />
            ) : (
              <ChevronDown data-icon="inline-end" />
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

function CalendarGridSkeleton() {
  return (
    <div className="grid grid-cols-7 gap-1">
      {Array.from({ length: 7 }).map((_, i) => {
        return <Skeleton key={i} className="h-6" />;
      })}
      {Array.from({ length: 35 }).map((_, i) => {
        return <Skeleton key={i} className="h-32" />;
      })}
    </div>
  );
}

/** The most posts the server returns per page. */
const POSTS_PER_PAGE = 200;

/**
 * Get every post, over as many pages as needed.
 *
 * Merged by id, because a post can move to another page between two requests.
 */
async function fetchAllPosts(spaceId: number, params: URLSearchParams): Promise<Post[]> {
  const fetchPage = (page: number) => {
    const query = new URLSearchParams(params);

    query.set("per_page", String(POSTS_PER_PAGE));
    query.set("page", String(page));

    return $fetch<Paginated<Post>>(`/spaces/${spaceId}/posts?${query.toString()}`);
  };

  const first = await fetchPage(1);

  const rest = await Promise.all(
    Array.from({ length: first.meta.last_page - 1 }, (_, i) => {
      return fetchPage(i + 2);
    }),
  );

  const byId = new Map<number, Post>();

  for (const { data } of [first, ...rest]) {
    for (const post of data) {
      byId.set(post.id, post);
    }
  }

  return [...byId.values()];
}

function PostsCalendar({
  space,
  currentMonth,
  filters,
  refreshKey,
  canCreate,
  canEdit,
  onEdit,
  onView,
  onSlotClick,
  onPlusClick,
}: {
  space: Space;
  currentMonth: Date;
  filters: { statuses: string[]; account_ids: string[] };
  refreshKey?: number;
  canCreate: boolean;
  canEdit: boolean;
  onEdit: (post: Post) => void;
  onView: (post: Post) => void;
  onSlotClick: (slot: Slot, date: Date) => void;
  onPlusClick: (date: Date) => void;
}) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [activePostId, setActivePostId] = useState<number | null>(null);

  const [movingPostIds, setMovingPostIds] = useState<Set<number>>(() => {
    return new Set();
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // Inertia creates new arrays on every visit, so compare their values.
  const statusesKey = filters.statuses.join(",");
  const accountIdsKey = filters.account_ids.join(",");

  useEffect(() => {
    // Ignore the answer for a month that is no longer shown.
    let stale = false;

    setLoadingPosts(true);
    const from = format(calendarStart, "yyyy-MM-dd 00:00:00");
    const to = format(calendarEnd, "yyyy-MM-dd 23:59:59");

    // Laravel needs `key[]=` for arrays, which ofetch doesn't write.
    const params = new URLSearchParams({ from, to });

    for (const status of filters.statuses) {
      params.append("statuses[]", status);
    }

    for (const id of filters.account_ids) {
      params.append("account_ids[]", id);
    }

    fetchAllPosts(space.id, params)
      .then((loaded) => {
        if (!stale) {
          setPosts(loaded);
        }
      })
      .catch((e) => {
        return console.error("Failed to fetch posts", e);
      })
      .finally(() => {
        if (!stale) {
          setLoadingPosts(false);
        }
      });

    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [space.id, currentMonth, statusesKey, accountIdsKey, refreshKey]);

  useEffect(() => {
    if (!canCreate) {
      setSlots([]);
      setLoadingSlots(false);

      return;
    }

    setLoadingSlots(true);
    $fetch<{ data: Slot[] }>(`/spaces/${space.id}/slots`)
      .then((json) => {
        return setSlots(json.data ?? []);
      })
      .catch((e) => {
        return console.error("Failed to fetch slots", e);
      })
      .finally(() => {
        return setLoadingSlots(false);
      });
  }, [space.id, canCreate]);

  const dateMap = useMemo(() => {
    return buildDateMap(posts);
  }, [posts]);

  const slotsByDow = useMemo(() => {
    return buildSlotsByDow(slots);
  }, [slots]);

  const loading = loadingPosts || loadingSlots;

  const activePost =
    activePostId === null
      ? null
      : posts.find((post) => {
          return post.id === activePostId;
        });

  const onDragStart = ({ active }: DragStartEvent) => {
    const postId = active.data.current?.postId;

    setActivePostId(typeof postId === "number" ? postId : null);
  };

  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    setActivePostId(null);

    const postId = active.data.current?.postId;
    const dayMs = over?.data.current?.dayMs;

    if (typeof postId !== "number" || typeof dayMs !== "number") {
      return;
    }

    const post = posts.find((candidate) => {
      return candidate.id === postId;
    });

    if (!post?.scheduled_at) {
      return;
    }

    const targetDay = new Date(dayMs);
    const nextScheduledAt = scheduledAtOnDay(post.scheduled_at, targetDay);

    if (!nextScheduledAt) {
      return;
    }

    if (format(new Date(post.scheduled_at), "yyyy-MM-dd") === format(targetDay, "yyyy-MM-dd")) {
      return;
    }

    if (nextScheduledAt <= new Date()) {
      toast.error("That time has already passed", {
        description: "Move the post to a future day or choose a later time first.",
      });

      return;
    }

    const previousScheduledAt = post.scheduled_at;
    const optimisticScheduledAt = nextScheduledAt.toISOString();

    setMovingPostIds((current) => {
      return new Set(current).add(post.id);
    });
    setPosts((current) => {
      return current.map((candidate) => {
        return candidate.id === post.id
          ? { ...candidate, scheduled_at: optimisticScheduledAt }
          : candidate;
      });
    });

    try {
      const response = await $fetch<{ data: Post }>(`/spaces/${space.id}/posts/${post.id}`, {
        method: "PUT",
        body: { at: nextScheduledAt.getTime() },
      });

      if (response.data) {
        setPosts((current) => {
          return current.map((candidate) => {
            return candidate.id === post.id ? response.data : candidate;
          });
        });
      }
    } catch {
      setPosts((current) => {
        return current.map((candidate) => {
          return candidate.id === post.id
            ? { ...candidate, scheduled_at: previousScheduledAt }
            : candidate;
        });
      });
      toast.error("Couldn't move the post", {
        description: "Its original schedule has been restored. Please try again.",
      });
    } finally {
      setMovingPostIds((current) => {
        const next = new Set(current);

        next.delete(post.id);

        return next;
      });
    }
  };

  return (
    <div>
      {/**
       * Stays visible while the calendar scrolls.
       *
       * `-mt-2 pt-2` keeps the gap above it, which would otherwise scroll away.
       */}
      <div className="sticky top-0 z-10 -mt-2 bg-sidebar pt-2">
        {!loading && (
          <div className="grid grid-cols-7 gap-1 bg-sidebar pb-1">
            {WEEKDAYS.map((d) => {
              return (
                <div
                  key={d}
                  className="px-2 py-1.5 text-center text-xs font-medium text-muted-foreground"
                >
                  {d}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {loading ? (
        <CalendarGridSkeleton />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={calendarCollisionDetection}
          onDragStart={onDragStart}
          onDragCancel={() => {
            return setActivePostId(null);
          }}
          onDragEnd={onDragEnd}
        >
          <div className="grid grid-cols-7 gap-1">
            {days.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const dow = jsToDbDow(getDay(day));

              return (
                <DayCell
                  key={key}
                  day={day}
                  posts={dateMap.get(key) ?? []}
                  slots={slotsByDow.get(dow) ?? []}
                  allPosts={posts}
                  canCreate={canCreate}
                  canEdit={canEdit}
                  movingPostIds={movingPostIds}
                  onEdit={onEdit}
                  onView={onView}
                  onSlotClick={onSlotClick}
                  onPlusClick={onPlusClick}
                />
              );
            })}
          </div>
          <DragOverlay>
            {activePost ? <CalendarPostDragPreview post={activePost} /> : null}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}

export { PostsCalendar, scheduledAtOnDay };
