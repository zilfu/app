import { addDays, format, isSameDay, isToday, isTomorrow, startOfHour } from "date-fns";
import type { Account, Post } from "@/shared/types";

/** How many tiles the row holds. */
export const TILE_COUNT = 5;

/** The hour a day without posting times is offered at. */
const DEFAULT_HOUR = 9;

export type PostTile = {
  kind: "post";
  key: string;
  at: Date;
  post: Post;
  /** Every account it goes to at that moment, the post's own first. */
  accounts: Account[];
};

export type FreeTile = {
  kind: "free";
  key: string;
  at: Date;
  /** One of the space's own posting times, rather than a day we picked. */
  isSlot: boolean;
};

export type ScheduleTile = PostTile | FreeTile;

/**
 * One tile per post as it was written. Sent to three accounts it is three
 * rows, and three copies of one photo would fill the row by themselves. An
 * account moved to a time of its own gets its own tile again.
 */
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

/** The next days with nothing planned, for a space that has no posting times. */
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

    // Late in the evening there is no hour of today left to offer.
    if (isSameDay(nextHour, now)) {
      days.push(nextHour);
    }
  }

  return days;
}

/**
 * The free times that follow the posts on show, so the row reads forwards. When
 * every one of them comes earlier, those are still better than an empty tile.
 */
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
 * What the row shows: the next posts, then free times to fill it up. Whoever
 * can write a post always gets at least one of those.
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

/** A tile's heading. A day we picked ourselves has no time worth reading out. */
export function tileLabel(tile: ScheduleTile, now: Date): string {
  const day = dayLabel(tile.at, now);

  return tile.kind === "free" && !tile.isSlot ? day : `${day}, ${format(tile.at, "HH:mm")}`;
}
