// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Account, Post, ScheduledComment, Space } from "@/shared/types";
import { resetInertia } from "@/test/inertia";
import { PostComposer } from "./post-composer";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});
vi.mock("@sentry/react", () => {
  return { captureException: vi.fn() };
});

const request = vi.hoisted(() => {
  return vi.fn();
});

vi.mock("@/shared/lib/api", () => {
  return { $fetch: request };
});

const space: Space = { id: 7, name: "Test space" };

function account(overrides: Partial<Account> = {}): Account {
  return {
    id: 1,
    social: "threads",
    display_name: "My Brand",
    handler: "brand",
    avatar: null,
    is_active: true,
    disconnected_at: null,
    ...overrides,
  } as Account;
}

function post(overrides: Partial<Post> = {}): Post {
  return {
    id: 10,
    content: "Ready to go",
    status: "1",
    scheduled_at: "2026-08-20T10:00:00Z",
    published_at: null,
    metadata: null,
    analytics: null,
    cluster_id: "c-1",
    account_id: 1,
    account: account(),
    children: [],
    media: [],
    ...overrides,
  };
}

function scheduledComment(overrides: Partial<ScheduledComment> = {}): ScheduledComment {
  return {
    id: 99,
    content: "Read the whole thing here: https://example.com",
    status: 1,
    delay_minutes: 45,
    scheduled_at: null,
    published_at: null,
    metadata: null,
    post_id: 10,
    account_id: 1,
    created_at: "2026-08-19T10:00:00Z",
    updated_at: "2026-08-19T10:00:00Z",
    ...overrides,
  };
}

describe("PostComposer intents", () => {
  beforeEach(() => {
    resetInertia();
    request.mockReset();
    request.mockResolvedValue({ data: [] });
  });

  it("names the sheet for what the writer is doing", () => {
    const { unmount } = render(
      <PostComposer
        intent="create"
        open
        onOpenChange={vi.fn()}
        space={space}
        accounts={[account()]}
      />,
    );

    expect(screen.getByText("Create Post")).toBeInTheDocument();
    unmount();

    const edit = render(
      <PostComposer intent="edit" open onOpenChange={vi.fn()} space={space} post={post()} />,
    );

    expect(screen.getByText("Edit Post")).toBeInTheDocument();
    edit.unmount();

    render(
      <PostComposer
        intent="edit"
        open
        onOpenChange={vi.fn()}
        space={space}
        post={post()}
        readOnly
      />,
    );

    expect(screen.getByText("View Post")).toBeInTheDocument();
  });

  it("shows a lone YouTube account's title field under the editor", () => {
    render(
      <PostComposer
        intent="create"
        open
        onOpenChange={vi.fn()}
        space={space}
        accounts={[account({ id: 3, social: "youtube", display_name: "Channel" })]}
      />,
    );

    expect(screen.getByText("Video title")).toBeInTheDocument();
  });

  it("offers no main-post switch for a single account, and still previews it", () => {
    render(
      <PostComposer
        intent="create"
        open
        onOpenChange={vi.fn()}
        space={space}
        accounts={[account({ id: 4, social: "x", display_name: "Brand" })]}
      />,
    );

    expect(screen.queryByRole("button", { name: /All accounts/ })).not.toBeInTheDocument();
    expect(screen.getByRole("article", { name: /^Preview on/ })).toBeInTheDocument();
  });

  it("shows the edited post's account as a card rather than a picker", () => {
    render(<PostComposer intent="edit" open onOpenChange={vi.fn()} space={space} post={post()} />);

    expect(screen.getAllByText(`@${post().account.handler}`).length).toBeGreaterThan(0);
    expect(screen.queryByRole("checkbox", { name: /My Brand/ })).not.toBeInTheDocument();
  });

  it("offers no save and no schedule while viewing a post", () => {
    render(
      <PostComposer
        intent="edit"
        open
        onOpenChange={vi.fn()}
        space={space}
        post={post()}
        readOnly
      />,
    );

    expect(screen.queryByRole("button", { name: /Update/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Post type")).not.toBeInTheDocument();
  });

  it("offers deletion from the edit sheet when the member may delete posts", async () => {
    const editedPost = post();
    const onDelete = vi.fn();

    render(
      <PostComposer
        intent="edit"
        open
        onOpenChange={vi.fn()}
        space={space}
        post={editedPost}
        canDelete
        onDelete={onDelete}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Delete post" }));

    expect(onDelete).toHaveBeenCalledWith(editedPost);
  });

  it("does not offer deletion without delete permission or while viewing", () => {
    const { rerender } = render(
      <PostComposer
        intent="edit"
        open
        onOpenChange={vi.fn()}
        space={space}
        post={post()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "Delete post" })).not.toBeInTheDocument();

    rerender(
      <PostComposer
        intent="edit"
        open
        onOpenChange={vi.fn()}
        space={space}
        post={post()}
        readOnly
        canDelete
        onDelete={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "Delete post" })).not.toBeInTheDocument();
  });

  it("hides the schedule from a non-publisher editing a scheduled post", () => {
    render(
      <PostComposer
        intent="edit"
        open
        onOpenChange={vi.fn()}
        space={space}
        post={post()}
        canPublish={false}
      />,
    );

    expect(screen.getByRole("button", { name: "Update Draft" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^When:/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change how this posts" })).not.toBeInTheDocument();
  });

  it("leaves a follow-up comment alone when the composer never offered to edit it", async () => {
    request.mockResolvedValue({});

    render(
      <PostComposer
        intent="edit"
        open
        onOpenChange={vi.fn()}
        space={space}
        canPublish
        post={post({
          account: account({ social: "x", display_name: "Company" }),
          scheduled_comments: [scheduledComment()],
        })}
      />,
    );

    expect(screen.queryByText("Follow-up comment")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Update Schedule" }));

    const commentCalls = request.mock.calls.filter(([url]) => {
      return String(url).includes("/comments/");
    });

    expect(commentCalls).toEqual([]);
  });

  it("renders an empty sheet when no post has been chosen", () => {
    render(<PostComposer intent="edit" open onOpenChange={vi.fn()} space={space} post={null} />);

    expect(screen.queryByText("Edit Post")).not.toBeInTheDocument();
  });
});

it.each([
  ["web", "Web"],
  ["api", "API"],
  ["cli", "CLI"],
  ["mcp", "MCP"],
  ["import", "Imported"],
  [null, "Unknown"],
] as const)("shows creation source %s in post details", (source, label) => {
  render(
    <PostComposer
      intent="edit"
      open
      readOnly
      onOpenChange={vi.fn()}
      space={space}
      post={post({ created_with: source })}
    />,
  );
  expect(screen.getByText(label)).toBeInTheDocument();
});

it("edits and saves a TikTok photo title separately from its caption", async () => {
  resetInertia();
  request.mockResolvedValue({});
  render(
    <PostComposer
      intent="edit"
      open
      onOpenChange={vi.fn()}
      space={space}
      canPublish
      post={post({
        account: account({ social: "tiktok" }),
        content: "A long caption ".repeat(200),
        metadata: { title: "Summer photos" },
        media: [
          {
            id: 1,
            url: "https://example.com/photo.jpg",
            type: "image",
            name: null,
            mime: "image/jpeg",
            width: 1080,
            height: 1080,
            size: 1000,
            alt: null,
            order: 0,
          },
        ],
      })}
    />,
  );
  const title = screen.getByRole("textbox", { name: "Photo title" });

  expect(title).toHaveValue("Summer photos");
  expect(title).toHaveAttribute("maxlength", "90");
  await userEvent.clear(title);
  await userEvent.type(title, "Autumn photos");
  await userEvent.click(screen.getByRole("button", { name: "Update Schedule" }));
  expect(request).toHaveBeenCalledWith(
    "/spaces/7/posts/10",
    expect.objectContaining({
      method: "PUT",
      body: expect.objectContaining({
        content: "A long caption ".repeat(200),
        metadata: expect.objectContaining({ title: "Autumn photos" }),
      }),
    }),
  );
});

it("does not offer a photo title for TikTok videos", () => {
  resetInertia();
  render(
    <PostComposer
      intent="edit"
      open
      onOpenChange={vi.fn()}
      space={space}
      post={post({
        account: account({ social: "tiktok" }),
        media: [
          {
            id: 1,
            url: "https://example.com/video.mp4",
            type: "video",
            name: null,
            mime: "video/mp4",
            width: 1080,
            height: 1920,
            size: 1000,
            alt: null,
            order: 0,
          },
        ],
      })}
    />,
  );
  expect(screen.queryByRole("textbox", { name: "Photo title" })).not.toBeInTheDocument();
});

it("names the PDF of a LinkedIn post, and suggests its file name", async () => {
  resetInertia();
  request.mockResolvedValue({});
  render(
    <PostComposer
      intent="edit"
      open
      onOpenChange={vi.fn()}
      space={space}
      canPublish
      post={post({
        account: account({ social: "linkedin" }),
        media: [
          {
            id: 1,
            url: "https://example.com/deck.pdf",
            type: "document",
            name: "final-v3.pdf",
            mime: "application/pdf",
            width: 0,
            height: 0,
            size: 1000,
            alt: null,
            order: 0,
          },
        ],
      })}
    />,
  );
  const title = screen.getByRole("textbox", { name: "Document title" });

  expect(title).toHaveAttribute("placeholder", "final-v3");
  await userEvent.type(title, "Hiring in 2027");
  await userEvent.click(screen.getByRole("button", { name: "Update Schedule" }));
  expect(request).toHaveBeenCalledWith(
    "/spaces/7/posts/10",
    expect.objectContaining({
      body: expect.objectContaining({
        media: [{ url: "https://example.com/deck.pdf", type: "document" }],
        metadata: { title: "Hiring in 2027" },
      }),
    }),
  );
});

async function chooseButton(name: string) {
  await userEvent.click(screen.getByRole("combobox", { name: "Button" }));
  await userEvent.click(await screen.findByRole("option", { name }));
}

describe("Google Business Profile", () => {
  const profile = account({ social: "google_business", display_name: "Corner Bakery" });

  const image = {
    id: 1,
    url: "https://example.com/bread.jpg",
    type: "image" as const,
    name: null,
    mime: "image/jpeg",
    width: 1080,
    height: 1080,
    size: 1000,
    alt: null,
    order: 0,
  };

  function edit(overrides: Partial<Post>) {
    render(
      <PostComposer
        intent="edit"
        open
        onOpenChange={vi.fn()}
        space={space}
        canPublish
        post={post({ account: profile, ...overrides })}
      />,
    );
  }

  beforeEach(() => {
    resetInertia();
    request.mockReset();
    request.mockResolvedValue({});
  });

  it("asks for a link once the post has a button that opens one", async () => {
    edit({});

    expect(screen.queryByRole("textbox", { name: "Button link" })).not.toBeInTheDocument();

    await chooseButton("Book");
    await userEvent.type(
      screen.getByRole("textbox", { name: "Button link" }),
      "https://example.com/book",
    );
    await userEvent.click(screen.getByRole("button", { name: "Update Schedule" }));

    expect(request).toHaveBeenCalledWith(
      "/spaces/7/posts/10",
      expect.objectContaining({
        body: expect.objectContaining({
          metadata: { call_to_action: "BOOK", link: "https://example.com/book" },
        }),
      }),
    );
  });

  it("drops the link when the button calls the business instead", async () => {
    edit({ metadata: { call_to_action: "BOOK", link: "https://example.com/book" } });

    await chooseButton("Call now");

    expect(screen.queryByRole("textbox", { name: "Button link" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Update Schedule" }));

    expect(request).toHaveBeenCalledWith(
      "/spaces/7/posts/10",
      expect.objectContaining({
        body: expect.objectContaining({ metadata: { call_to_action: "CALL" } }),
      }),
    );
  });

  it("warns about media the network does not take", () => {
    edit({ media: [image, { ...image, id: 2, order: 1 }] });

    expect(screen.getByText(/takes one image/)).toBeInTheDocument();
  });

  it("warns about a video", () => {
    edit({ media: [{ ...image, type: "video", mime: "video/mp4" }] });

    expect(screen.getByText(/does not take videos/)).toBeInTheDocument();
  });
});
