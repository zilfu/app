// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Post, Space } from "@/shared/types";
import { resetInertia } from "@/test/inertia";
import { PostsCalendar } from "./posts-calendar";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

const request = vi.hoisted(() => {
  return vi.fn();
});

vi.mock("@/shared/lib/api", () => {
  return { $fetch: request };
});

const space: Space = { id: 3, name: "Test space" };

const MONTH = new Date(2099, 5, 15);
const DAY = "2099-06-15T10:00:00Z";

const PAST_MONTH = new Date(2020, 5, 15);
const PAST_DAY = "2020-06-15T10:00:00Z";

function post(overrides: Partial<Post> = {}): Post {
  return {
    id: 1,
    content: "Hello",
    status: "2",
    scheduled_at: DAY,
    published_at: null,
    metadata: null,
    analytics: null,
    cluster_id: "c-1",
    account_id: 1,
    account: {
      id: 1,
      social: "threads",
      display_name: "My Brand",
      handler: "brand",
      avatar: null,
      is_active: true,
      disconnected_at: null,
    },
    children: [],
    media: [],
    ...overrides,
  } as Post;
}

function renderCalendar(
  posts: Post[],
  { month = MONTH, onEdit = vi.fn(), onView = vi.fn(), onPlusClick = vi.fn() } = {},
) {
  request.mockImplementation((url: string) => {
    if (url.includes("/slots")) {
      return Promise.resolve({ data: [] });
    }

    const query = new URL(url, "https://zilfu.test").searchParams;
    const page = Number(query.get("page"));
    const perPage = Number(query.get("per_page"));

    return Promise.resolve({
      data: posts.slice((page - 1) * perPage, page * perPage),
      meta: { last_page: Math.max(1, Math.ceil(posts.length / perPage)) },
    });
  });

  render(
    <PostsCalendar
      space={space}
      currentMonth={month}
      filters={{ statuses: [], account_ids: [] }}
      canCreate
      canEdit
      onEdit={onEdit}
      onView={onView}
      onSlotClick={vi.fn()}
      onPlusClick={onPlusClick}
    />,
  );

  return { onEdit, onView, onPlusClick };
}

describe("PostsCalendar", () => {
  beforeEach(() => {
    resetInertia();
    request.mockReset();
  });

  it("does not announce an undraggable but openable card as disabled", async () => {
    const { onEdit } = renderCalendar(
      [post({ id: 7, status: "0", content: "Last year", scheduled_at: PAST_DAY })],
      { month: PAST_MONTH },
    );

    const card = await screen.findByRole("button", { name: /Last year/ });

    expect(card).not.toHaveAttribute("aria-disabled", "true");
    expect(card).not.toHaveAttribute("aria-roledescription", "draggable");

    await userEvent.click(card);
    expect(onEdit).toHaveBeenCalled();
  });

  it("opens a published post to read it, not to edit it", async () => {
    const published = post({
      status: "1",
      content: "Already live",
      scheduled_at: PAST_DAY,
      published_at: PAST_DAY,
    });

    const { onEdit, onView } = renderCalendar([published], { month: PAST_MONTH });

    await userEvent.click(await screen.findByRole("button", { name: /Already live/ }));

    expect(onView).toHaveBeenCalledWith(published);
    expect(onEdit).not.toHaveBeenCalled();
  });

  it("shows every post of a month that spans several pages", async () => {
    const posts = Array.from({ length: 401 }, (_, i) => {
      return post({
        id: i + 1,
        content: `Post ${i + 1}`,
        scheduled_at: `2099-06-${String((i % 28) + 1).padStart(2, "0")}T10:00:00Z`,
      });
    });

    posts[400].scheduled_at = "2099-06-30T10:00:00Z";

    renderCalendar(posts);

    expect(await screen.findByText("Post 401")).toBeInTheDocument();
  });

  it("expands the day from the overflow counter rather than opening the composer", async () => {
    const posts = Array.from({ length: 8 }, (_, i) => {
      return post({ id: i + 1, content: `Post ${i + 1}` });
    });

    const { onPlusClick } = renderCalendar(posts);

    const more = await screen.findByRole("button", { name: "+2 more" });

    expect(more).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(more);

    expect(onPlusClick).not.toHaveBeenCalled();
    expect(await screen.findByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await waitFor(() => {
      return expect(screen.getByText("Post 8")).toBeInTheDocument();
    });
  });

  it("collapses the day again", async () => {
    const posts = Array.from({ length: 8 }, (_, i) => {
      return post({ id: i + 1, content: `Post ${i + 1}` });
    });

    renderCalendar(posts);

    await userEvent.click(await screen.findByRole("button", { name: "+2 more" }));
    await userEvent.click(await screen.findByRole("button", { name: "Show less" }));

    expect(await screen.findByRole("button", { name: "+2 more" })).toBeInTheDocument();
    expect(screen.queryByText("Post 8")).not.toBeInTheDocument();
  });
});
