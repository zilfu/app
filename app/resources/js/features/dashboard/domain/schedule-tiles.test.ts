import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Post } from "@/shared/types";
import { scheduleTiles, tileLabel } from "./schedule-tiles";

const NOW = new Date(2026, 11, 26, 14, 20);

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

function at(day: number, hour: number): string {
  return new Date(2026, 11, day, hour).toISOString();
}

function post(id: number, scheduledAt: string, cluster = `c${id}`): Post {
  return {
    id,
    cluster_id: cluster,
    scheduled_at: scheduledAt,
    account: { id: id * 10 },
    media: [],
  } as unknown as Post;
}

function labels(input: Partial<Parameters<typeof scheduleTiles>[0]>): string[] {
  return scheduleTiles({ posts: [], freeSlots: [], canCreate: true, now: NOW, ...input }).map(
    (tile) => {
      return `${tile.kind} ${tileLabel(tile, NOW)}`;
    },
  );
}

describe("posts", () => {
  it("shows a post sent to several accounts once, with all of them", () => {
    const [tile] = scheduleTiles({
      posts: [post(1, at(27, 9), "same"), post(2, at(27, 9), "same")],
      freeSlots: [],
      canCreate: false,
      now: NOW,
    });

    expect(tile).toMatchObject({ kind: "post", accounts: [{ id: 10 }, { id: 20 }] });
  });

  it("splits it again when one account was moved to another time", () => {
    expect(
      labels({
        posts: [post(1, at(27, 9), "same"), post(2, at(28, 9), "same")],
        canCreate: false,
      }),
    ).toEqual(["post Tomorrow, 09:00", "post Mon 28, 09:00"]);
  });

  it("offers no free times to someone who cannot write a post", () => {
    expect(labels({ freeSlots: [at(27, 9)], canCreate: false })).toEqual([]);
  });
});

describe("free times", () => {
  it("keeps a place to write a post however many are planned", () => {
    const posts = [27, 28, 29, 30, 31].map((day) => {
      return post(day, at(day, 9));
    });

    expect(labels({ posts, freeSlots: [at(27, 18), at(31, 18)] })).toEqual([
      "post Tomorrow, 09:00",
      "post Mon 28, 09:00",
      "post Tue 29, 09:00",
      "post Wed 30, 09:00",
      "free Thu 31, 18:00",
    ]);
  });

  it("falls back to an earlier free time when none follows the posts", () => {
    expect(labels({ posts: [post(1, at(30, 9))], freeSlots: [at(28, 9)] })).toEqual([
      "post Wed 30, 09:00",
      "free Mon 28, 09:00",
    ]);
  });

  it("offers the next empty days when the space has no posting times", () => {
    expect(labels({ posts: [post(1, at(27, 9))] })).toEqual([
      "post Tomorrow, 09:00",
      "free Today",
      "free Mon 28",
      "free Tue 29",
      "free Wed 30",
    ]);
  });

  it("aims today at the next full hour and other days at nine", () => {
    const tiles = scheduleTiles({ posts: [], freeSlots: [], canCreate: true, now: NOW });

    expect(tiles[0].at).toEqual(new Date(2026, 11, 26, 15));
    expect(tiles[1].at).toEqual(new Date(2026, 11, 27, 9));
  });

  it("starts tomorrow when today has no hour left", () => {
    const late = new Date(2026, 11, 26, 23, 30);
    const [tile] = scheduleTiles({ posts: [], freeSlots: [], canCreate: true, now: late });

    expect(tile.at).toEqual(new Date(2026, 11, 27, 9));
  });
});

it("adds the month once a day is more than a week away", () => {
  expect(labels({ freeSlots: [new Date(2027, 0, 4, 9).toISOString()] })).toEqual([
    "free Mon 4 Jan, 09:00",
  ]);
});
