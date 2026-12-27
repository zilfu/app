// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Account } from "@/shared/types";
import { formRequests, resetInertia } from "@/test/inertia";
import { PostComposer } from "./post-composer";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

vi.mock("@/shared/lib/api", () => {
  return { $fetch: vi.fn() };
});

vi.mock("@/shared/hooks/use-media-upload", () => {
  const media = [
    {
      id: 5,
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
  ];

  return {
    useMediaUpload: () => {
      return {
        media,
        uploading: false,
        upload: vi.fn(),
        remove: vi.fn(),
        reorder: vi.fn(),
        reset: vi.fn(),
        initialize: vi.fn(),
      };
    },
  };
});

function account(id: number, display_name: string, social = "linkedin"): Account {
  return {
    id,
    social,
    display_name,
    handler: display_name.toLowerCase(),
    avatar: null,
    is_active: true,
    disconnected_at: null,
  } as Account;
}

function compose(accounts: Account[]) {
  render(
    <PostComposer
      intent="create"
      open
      onOpenChange={() => {}}
      space={{ id: 7, name: "Test space" }}
      accounts={accounts}
    />,
  );
}

const title = () => {
  return screen.getByRole("textbox", { name: "Document title" });
};

async function scheduledTitles() {
  await userEvent.click(screen.getByRole("button", { name: "Schedule" }));

  const items = formRequests[0].data.items as { metadata?: { title?: string } }[];

  return items.map((item) => {
    return item.metadata?.title;
  });
}

describe("PostComposer document title", () => {
  beforeEach(() => {
    resetInertia();
  });

  it("gives one title to every linkedin account", async () => {
    compose([account(1, "Profile"), account(2, "Page")]);

    expect(title()).toHaveAttribute("placeholder", "final-v3");
    await userEvent.type(title(), "Hiring in 2027");

    expect(await scheduledTitles()).toEqual(["Hiring in 2027", "Hiring in 2027"]);
  });

  it("lets one account have its own title", async () => {
    compose([account(1, "Profile"), account(2, "Page")]);

    await userEvent.type(title(), "Shared");
    await userEvent.click(screen.getByRole("button", { name: /^Edit for Page/ }));

    expect(title()).toHaveValue("");
    expect(title()).toHaveAttribute("placeholder", "Shared");
    await userEvent.type(title(), "Own");

    expect(await scheduledTitles()).toEqual(["Shared", "Own"]);
  });

  it("keeps the title of a single account when another one is added", async () => {
    compose([account(1, "Profile"), account(2, "Page")]);

    await userEvent.click(screen.getByRole("checkbox", { name: /Page/ }));
    await userEvent.type(title(), "Hiring in 2027");
    await userEvent.click(screen.getByRole("checkbox", { name: /Page/ }));

    expect(title()).toHaveValue("Hiring in 2027");
    expect(await scheduledTitles()).toEqual(["Hiring in 2027", "Hiring in 2027"]);
  });

  it("shows no shared title while another network is selected", () => {
    compose([account(1, "Profile"), account(2, "Threads", "threads")]);

    expect(screen.queryByRole("textbox", { name: "Document title" })).not.toBeInTheDocument();
  });
});
