// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Account, Space } from "@/shared/types";
import { formRequests, resetInertia, setFormErrors } from "@/test/inertia";
import { PostComposer } from "./post-composer";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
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

const CHOICE: Record<string, string> = {
  "Publish Now": "Publish now",
  Schedule: "Pick date & time",
  Slot: "Next slot",
  Draft: "Draft",
};

async function chooseMode(name: string) {
  await userEvent.click(screen.getByRole("button", { name: /^Choose when/ }));
  await userEvent.click(screen.getByRole("radio", { name: CHOICE[name] }));
}

const toggleFor = (name: string) => {
  return screen.getByRole("checkbox", { name: new RegExp(name) });
};

describe("PostComposer (create) account defaults", () => {
  beforeEach(() => {
    resetInertia();
    request.mockReset();
  });

  it("leaves a disconnected account unselected but allows deliberately selecting it", async () => {
    render(
      <PostComposer
        intent="create"
        open
        onOpenChange={() => {}}
        space={space}
        accounts={[
          account({ id: 1, display_name: "Live", handler: "live" }),
          account({
            id: 2,
            display_name: "Revoked",
            handler: "revoked",
            disconnected_at: "2026-08-01T00:00:00+00:00",
          }),
        ]}
      />,
    );

    expect(toggleFor("Live")).toHaveAttribute("aria-checked", "true");
    expect(toggleFor("Revoked")).toHaveAttribute("aria-checked", "false");
    await userEvent.click(toggleFor("Revoked"));
    expect(toggleFor("Revoked")).toHaveAttribute("aria-checked", "true");
  });
});

describe("PostComposer (create) shape refusals", () => {
  beforeEach(() => {
    resetInertia();
    request.mockReset();
  });

  const REFUSAL = "A YouTube post needs a video.";
  const NAMED = `@channel — ${REFUSAL}`;

  async function submitAndBeRefused() {
    setFormErrors({ "items.0.social": REFUSAL });

    render(
      <PostComposer
        intent="create"
        open
        onOpenChange={() => {}}
        space={space}
        accounts={[
          account({ id: 1, display_name: "Channel", handler: "channel", social: "youtube" }),
          account({ id: 2, display_name: "Brand", handler: "brand" }),
        ]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Schedule" }));
  }

  it("shows the refusal at the top of the composer, naming the account", async () => {
    await submitAndBeRefused();

    expect(await screen.findByText(NAMED)).toBeInTheDocument();
  });

  it("takes the banner down once an account is added", async () => {
    await submitAndBeRefused();

    expect(await screen.findByText(NAMED)).toBeInTheDocument();

    await userEvent.click(toggleFor("Brand"));
    await userEvent.click(toggleFor("Brand"));

    expect(screen.queryByText(NAMED)).not.toBeInTheDocument();
  });

  it("takes the refusal down when its own account is deselected", async () => {
    await submitAndBeRefused();

    expect(await screen.findByText(NAMED)).toBeInTheDocument();

    await userEvent.click(toggleFor("Channel"));

    expect(screen.queryByText(NAMED)).not.toBeInTheDocument();
  });

  it("takes the banner down once the writer starts fixing it", async () => {
    await submitAndBeRefused();

    expect(await screen.findByText(NAMED)).toBeInTheDocument();

    await userEvent.type(screen.getAllByPlaceholderText("What's on your mind?")[0], "a");

    expect(screen.queryByText(NAMED)).not.toBeInTheDocument();
  });
});

describe("PostComposer (create) payload", () => {
  beforeEach(() => {
    resetInertia();
    request.mockReset();
    request.mockResolvedValue({ data: [] });
  });

  async function submitWith(accounts: Account[], drive?: () => Promise<void>) {
    render(
      <PostComposer
        intent="create"
        open
        onOpenChange={() => {}}
        space={space}
        accounts={accounts}
      />,
    );

    await userEvent.type(screen.getAllByPlaceholderText("What's on your mind?")[0], "shared body");
    await drive?.();
    await userEvent.click(screen.getByRole("button", { name: "Schedule" }));

    return formRequests[0];
  }

  it("fans one body out to every selected account", async () => {
    const sent = await submitWith([
      account({ id: 1, display_name: "Alpha", handler: "alpha" }),
      account({ id: 2, social: "x", display_name: "Beta", handler: "beta" }),
    ]);

    expect(sent.method).toBe("post");
    expect(sent.url).toBe("/spaces/7/posts");
    expect(sent.data).toMatchObject({ space_id: 7, is_draft: false });
    expect(typeof sent.data.at).toBe("number");
    expect(sent.data.items).toEqual([
      { account_id: "1", social: "threads", main: { content: "shared body", media: [] } },
      { account_id: "2", social: "x", main: { content: "shared body", media: [] } },
    ]);
  });

  it("lets a per-account override win over the shared body", async () => {
    const sent = await submitWith(
      [
        account({ id: 1, display_name: "Alpha", handler: "alpha" }),
        account({ id: 2, social: "x", display_name: "Beta", handler: "beta" }),
      ],
      async () => {
        await userEvent.click(screen.getByRole("button", { name: /^Edit for Beta \(@beta\)/ }));

        const box = screen.getByRole("textbox", { name: "Text for Beta (@beta)" });

        await userEvent.clear(box);
        await userEvent.type(box, "just for Beta");
      },
    );

    expect(
      (sent.data.items as { main: { content: string } }[]).map((i) => {
        return i.main.content;
      }),
    ).toEqual(["shared body", "just for Beta"]);
  });

  it("omits metadata and comment when there is nothing to say", async () => {
    const sent = await submitWith([account({ id: 1, social: "x", display_name: "Beta" })]);

    expect((sent.data.items as unknown[])[0]).not.toHaveProperty("metadata");
    expect(sent.data).not.toHaveProperty("comment");
  });

  it("treats a blank follow-up comment as none at all", async () => {
    const sent = await submitWith([account({ id: 1 })], async () => {
      await userEvent.click(screen.getByRole("button", { name: "Add follow-up comment" }));
      await userEvent.type(screen.getByPlaceholderText("Add a comment with your link…"), "   ");
    });

    expect(sent.data).not.toHaveProperty("comment");
  });

  it("sends the follow-up comment with its delay when one is written", async () => {
    const sent = await submitWith([account({ id: 1 })], async () => {
      await userEvent.click(screen.getByRole("button", { name: "Add follow-up comment" }));
      await userEvent.type(
        screen.getByPlaceholderText("Add a comment with your link…"),
        "more here",
      );
    });

    expect(sent.data.comment).toEqual({ content: "more here", delay_minutes: 45 });
  });
});

/** Opens the version of an account, and makes it a story. */
async function makeStory(name: string) {
  await userEvent.click(screen.getByRole("button", { name: new RegExp(`^Edit for ${name}`) }));
  await userEvent.click(screen.getByRole("radio", { name: "Story" }));
}

describe("PostComposer (create) stories", () => {
  beforeEach(() => {
    resetInertia();
    request.mockReset();
    request.mockResolvedValue({ data: [] });
  });

  const everyone = [
    account({ id: 1, social: "instagram", display_name: "Insta", handler: "insta" }),
    account({ id: 2, social: "facebook", display_name: "Page", handler: "page" }),
    account({ id: 3, social: "threads", display_name: "Threads", handler: "threads" }),
  ];

  function compose(accounts: Account[]) {
    render(
      <PostComposer
        intent="create"
        open
        onOpenChange={() => {}}
        space={space}
        accounts={accounts}
      />,
    );
  }

  it("offers the choice on an open instagram or facebook account only", async () => {
    compose(everyone);

    expect(screen.queryByRole("radio", { name: "Story" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Edit for Insta/ }));
    expect(screen.getByText("Publish on Instagram as")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Edit for Page/ }));
    expect(screen.getByText("Publish on Facebook as")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Edit for Threads/ }));
    expect(screen.queryByRole("radio", { name: "Story" })).not.toBeInTheDocument();
  });

  it("makes a story of one account and a post of the others", async () => {
    compose(everyone);

    await makeStory("Page");

    expect(screen.getByLabelText("Story preview on Facebook")).toBeInTheDocument();
    expect(screen.getByText("Story · Needs an image or a video")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Schedule" }));

    const items = formRequests[0].data.items as { metadata?: unknown }[];

    expect(
      items.map((item) => {
        return item.metadata;
      }),
    ).toEqual([undefined, { post_type: "story" }, undefined]);
  });

  it("drops the follow-up comment when there are only stories", async () => {
    compose([everyone[0]]);

    await userEvent.click(screen.getByRole("button", { name: "Add follow-up comment" }));
    await userEvent.type(screen.getByPlaceholderText("Add a comment with your link…"), "more");
    await userEvent.click(screen.getByRole("radio", { name: "Story" }));

    expect(screen.queryByPlaceholderText("Add a comment with your link…")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Schedule" }));

    expect(formRequests[0].data).not.toHaveProperty("comment");
  });

  it("asks for the file instead of the text on a story", async () => {
    compose(everyone);

    await userEvent.type(screen.getByRole("textbox", { name: "Main post" }), "Winter menu");
    await makeStory("Insta");

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add media" })).toHaveTextContent(
      "Add an image or a video",
    );

    // The other accounts still show the text.
    expect(screen.getByRole("heading", { name: "Create Post" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /All accounts/ }));

    expect(screen.getByRole("textbox", { name: "Main post" })).toHaveValue("Winter menu");
  });

  it("asks for the file in the shared version when every account is a story", async () => {
    compose(everyone.slice(0, 2));

    await makeStory("Insta");
    await makeStory("Page");
    await userEvent.click(screen.getByRole("button", { name: /All accounts/ }));

    expect(screen.getByRole("heading", { name: "Create Story" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("offers no story on the other networks", () => {
    compose([everyone[2]]);

    expect(screen.queryByRole("radio", { name: "Story" })).not.toBeInTheDocument();
  });
});

describe("PostComposer (create) schedule", () => {
  beforeEach(() => {
    resetInertia();
    request.mockReset();
    request.mockResolvedValue({ data: [] });
  });

  async function compose() {
    render(
      <PostComposer
        intent="create"
        open
        onOpenChange={() => {}}
        space={space}
        accounts={[account({ id: 1, display_name: "Alpha", handler: "alpha" })]}
      />,
    );

    await userEvent.type(screen.getAllByPlaceholderText("What's on your mind?")[0], "body");
  }

  it("still aims at a moment after a trip through Publish Now", async () => {
    await compose();

    await chooseMode("Publish Now");
    await chooseMode("Schedule");
    await userEvent.click(screen.getByRole("button", { name: "Schedule" }));

    expect(formRequests).toHaveLength(1);
    expect(typeof formRequests[0].data.at).toBe("number");
    expect(formRequests[0].data.is_draft).toBe(false);
  });

  it("refuses a slot post when the space has no posting times", async () => {
    await compose();

    await chooseMode("Slot");
    await userEvent.click(screen.getByRole("button", { name: "Schedule Slot" }));

    expect(await screen.findByText(/no posting times to slot this into/i)).toBeInTheDocument();
    expect(formRequests).toEqual([]);
  });

  it("takes the refusal down once another mode is chosen", async () => {
    await compose();

    await chooseMode("Slot");
    await userEvent.click(screen.getByRole("button", { name: "Schedule Slot" }));

    expect(await screen.findByText(/no posting times to slot this into/i)).toBeInTheDocument();

    await chooseMode("Draft");
    await userEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(screen.queryByText(/no posting times to slot this into/i)).not.toBeInTheDocument();
    expect(formRequests).toHaveLength(1);
  });
});

describe("PostComposer (create) refusal marks", () => {
  beforeEach(() => {
    resetInertia();
    request.mockReset();
    request.mockResolvedValue({ data: [] });
  });

  it("marks only the account its refusal is about", async () => {
    setFormErrors({ "items.1.account_id": "Account not found." });

    render(
      <PostComposer
        intent="create"
        open
        onOpenChange={() => {}}
        space={space}
        accounts={[
          account({ id: 1, display_name: "Alpha", handler: "alpha" }),
          account({ id: 2, social: "x", display_name: "Beta", handler: "beta" }),
        ]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Schedule" }));

    expect(await screen.findByText(/@beta — Account not found\./)).toBeInTheDocument();
    expect(toggleFor("Beta")).toHaveAttribute("aria-invalid", "true");
    expect(toggleFor("Alpha")).not.toHaveAttribute("aria-invalid", "true");
  });

  it("lets the follow-up comment section be closed while its refusal stands", async () => {
    setFormErrors({ "comment.content": "Write the follow-up comment, or remove it." });

    render(
      <PostComposer
        intent="create"
        open
        onOpenChange={() => {}}
        space={space}
        accounts={[account({ id: 1, display_name: "Alpha", handler: "alpha" })]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Schedule" }));

    expect(await screen.findByPlaceholderText("Add a comment with your link…")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Remove follow-up comment" }));

    expect(screen.queryByPlaceholderText("Add a comment with your link…")).not.toBeInTheDocument();
  });
});

describe("PostComposer (create) board fetching", () => {
  beforeEach(() => {
    resetInertia();
    request.mockReset();
    request.mockResolvedValue({ data: [] });
  });

  it("does not ask again when the writer changes an unrelated account", async () => {
    render(
      <PostComposer
        intent="create"
        open
        onOpenChange={() => {}}
        space={space}
        accounts={[
          account({ id: 1, social: "pinterest", display_name: "Pins", handler: "pins" }),
          account({ id: 2, social: "x", display_name: "Beta", handler: "beta" }),
        ]}
      />,
    );

    const boardCalls = () => {
      return request.mock.calls.filter((call) => {
        return String(call[0]).endsWith("/accounts/1/boards");
      });
    };

    const onOpen = boardCalls().length;

    await userEvent.click(toggleFor("Beta"));
    await userEvent.click(toggleFor("Beta"));

    expect(boardCalls()).toHaveLength(onOpen);
  });
});
