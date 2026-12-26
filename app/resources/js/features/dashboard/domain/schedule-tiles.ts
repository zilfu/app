import { addDays, format, isSameDay, isToday, isTomorrow, startOfHour } from "date-fns";
import type { Account, Post } from "@/shared/types";

export const TILE_COUNT = 5;

/** The hour to suggest without posting times. */
const DEFAULT_HOUR = 9;

export type PostTile = {
  kind: "post";
  key: string;
  at: Date;
  post: Post;
  /** Every account the post goes to at this time, starting with its own. */
  accounts: Account[];
};

export type FreeTile = {
  kind: "free";
  key: string;
  at: Date;
  /** Whether this is one of the space's posting times. */
  isSlot: boolean;
};

export type ScheduleTile = PostTile | FreeTile;

/** Merge the posts that were written together, unless their times differ. */
function postTiles(posts: Post[]): PostTile[] {
  const tiles = new Map<string, PostTile>();

  for (const post of posts) {
    if (!post.scheduled_at) {
      continue;
    }

    const key = `${post.cluster_id}|${post.scheduled_at}`;
    const tile = tiles.get(key);

    if (tile) {
      tile.accounts.push(post.account);
    } else {
      tiles.set(key, {
        kind: "post",
        key,
        at: new Date(post.scheduled_at),
        post,
        accounts: [post.account],
      });
    }
  }

  return [...tiles.values()];
}

/** Get the next days without posts, for a space without posting times. */
function emptyDays(taken: Date[], now: Date): Date[] {
  const days: Date[] = [];

  for (let offset = 0; days.length < TILE_COUNT; offset++) {
    const day = addDays(now, offset);

    const isTaken = taken.some((date) => {
      return isSameDay(date, day);
    });

    if (isTaken) {
      continue;
    }

    day.setHours(DEFAULT_HOUR, 0, 0, 0);

    if (day > now) {
      days.push(day);

      continue;
    }

    const nextHour = addHour(now);

    // Today has no full hour left.
    if (isSameDay(nextHour, now)) {
      days.push(nextHour);
    }
  }

  return days;
}

/** Get the free times after the last post, or the earlier ones when there are none. */
function slotsAfter(shown: PostTile[], freeSlots: string[]): Date[] {
  const last = shown.at(-1)?.at;

  const slots = freeSlots.map((iso) => {
    return new Date(iso);
  });

  const following = slots.filter((slot) => {
    return !last || slot > last;
  });

  return following.length > 0 ? following : slots;
}

function addHour(date: Date): Date {
  const next = startOfHour(date);

  next.setHours(next.getHours() + 1);

  return next;
}

/**
 * Get the tiles to show: the next posts, then free times.
 *
 * Whoever can write posts always gets at least one free time.
 */
export function scheduleTiles({
  posts,
  freeSlots,
  canCreate,
  now,
}: {
  posts: Post[];
  freeSlots: string[];
  canCreate: boolean;
  now: Date;
}): ScheduleTile[] {
  const planned = postTiles(posts);

  if (!canCreate) {
    return planned.slice(0, TILE_COUNT);
  }

  const shown = planned.slice(0, TILE_COUNT - 1);
  const hasSlots = freeSlots.length > 0;

  const free = hasSlots
    ? slotsAfter(shown, freeSlots)
    : emptyDays(
        planned.map(({ at }) => {
          return at;
        }),
        now,
      );

  return [
    ...shown,
    ...free.slice(0, TILE_COUNT - shown.length).map((at): FreeTile => {
      return { kind: "free", key: at.toISOString(), at, isSlot: hasSlots };
    }),
  ];
}

/** "Today", "Tomorrow", "Mon 28" this week, "Mon 4 Jan" after it. */
export function dayLabel(date: Date, now: Date): string {
  if (isToday(date)) {
    return "Today";
  }

  if (isTomorrow(date)) {
    return "Tomorrow";
  }

  return format(date, date < addDays(now, 7) ? "EEE d" : "EEE d MMM");
}

/** Get the title of a tile. Only a real posting time shows the hour. */
export function tileLabel(tile: ScheduleTile, now: Date): string {
  const day = dayLabel(tile.at, now);

  return tile.kind === "free" && !tile.isSlot ? day : `${day}, ${format(tile.at, "HH:mm")}`;
}
