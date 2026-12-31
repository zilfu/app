// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import type { Account, Space } from "@/shared/types";
import { resetInertia, router, setPageProps, setRouterErrors } from "@/test/inertia";
import ImportPosts from "./import";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

const request = vi.hoisted(() => {
  return vi.fn();
});

vi.mock("@/shared/lib/api", () => {
  return { $fetch: request };
});

const space: Space = { id: 3, name: "Acme", timezone: "Europe/Rome" };

function account(id: number, social: string, name: string): Account {
  return {
    id,
    social,
    display_name: name,
    handler: name.toLowerCase(),
    avatar: null,
    is_active: true,
    quota_parked_at: null,
    disconnected_at: null,
  };
}

const accounts = [account(1, "x", "Acme"), account(2, "threads", "Acme")];

function signIn(permissions: string[]) {
  setPageProps({
    current_space_id: 3,
    auth: {
      user: { id: 1 },
      paused_organizations: [],
      spaces: [{ ...space, is_owner: false, role: "creator", permissions }],
    },
  });
}

/** The problems that the server finds, by row. */
let problems: { line: number; message: string; duplicate: boolean }[] = [];

beforeEach(() => {
  resetInertia();
  setRouterErrors({});
  signIn(["create_posts", "publish_posts"]);
  problems = [];
  request.mockReset();
  request.mockImplementation((url: string) => {
    return Promise.resolve({ data: url.endsWith("/check") ? problems : [] });
  });
});

async function openFile(csv: string, connected = accounts) {
  const view = render(
    <ImportPosts space={space} accounts={{ data: connected }} max_rows={2} recent={[]} />,
  );

  await userEvent.upload(
    screen.getByLabelText("CSV file"),
    new File([csv], "calendar.csv", { type: "text/csv" }),
  );

  return view;
}

type Sent = { file_name: string; rows: { line: number; at: number | null; is_draft: boolean }[] };

function sent(): Sent {
  return router.post.mock.calls[0][1] as Sent;
}

const TWO_POSTS =
  "Scheduled Time,Network,Content\n2099-01-05 09:00,X,First\n2099-01-06 09:00,Threads,Second";

it("imports the posts of a file in the workspace's timezone", async () => {
  await openFile(TWO_POSTS);

  await userEvent.click(await screen.findByRole("button", { name: "Import 2 posts" }));

  expect(router.post.mock.calls[0][0]).toBe("/spaces/3/csv-imports");
  expect(sent().file_name).toBe("calendar.csv");
  expect(sent().rows).toMatchObject([
    { line: 2, at: Date.UTC(2099, 0, 5, 8), is_draft: false, items: [{ account_id: 1 }] },
    { line: 3, at: Date.UTC(2099, 0, 6, 8), is_draft: false, items: [{ account_id: 2 }] },
  ]);
});

it("leaves out the rows that the server refuses, and shows why", async () => {
  problems = [{ line: 3, message: "The text is too long.", duplicate: false }];
  await openFile(TWO_POSTS);

  await userEvent.click(await screen.findByRole("button", { name: "Import 1 post" }));

  await userEvent.click(screen.getByRole("tab", { name: /To fix/ }));

  expect(screen.getByRole("tab", { name: /To fix ?1/ })).toBeInTheDocument();
  expect(screen.getByText("The text is too long.")).toBeInTheDocument();
  expect(
    sent().rows.map((row) => {
      return row.line;
    }),
  ).toEqual([2]);
});

it("leaves out the posts that are in Zilfu already, without asking for a fix", async () => {
  problems = [{ line: 2, message: "This post is already in Zilfu.", duplicate: true }];
  await openFile(TWO_POSTS);

  expect(await screen.findByRole("button", { name: "Import 1 post" })).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: /To fix ?0/ })).toBeInTheDocument();

  await userEvent.click(screen.getByRole("tab", { name: /Left out ?1/ }));

  expect(screen.getByText("This post is already in Zilfu.")).toBeInTheDocument();
});

it("saves everything as drafts when asked", async () => {
  await openFile(TWO_POSTS);
  await userEvent.click(await screen.findByRole("radio", { name: /Save everything as drafts/ }));
  await userEvent.click(await screen.findByRole("button", { name: "Save 2 drafts" }));

  expect(
    sent().rows.every((row) => {
      return row.is_draft;
    }),
  ).toBe(true);
});

it("tells people who can't publish that the posts need an approval", async () => {
  signIn(["create_posts"]);
  await openFile(TWO_POSTS);

  expect(
    await screen.findByRole("button", { name: "Send 2 posts for approval" }),
  ).toBeInTheDocument();
});

it("waits for an account when it can't be sure", async () => {
  await openFile("Date,Text\n2099-01-05 09:00,Hello");

  expect(screen.getByRole("button", { name: "Import 0 posts" })).toBeDisabled();
  expect(screen.getByText("1 row has no account yet.")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Accounts for All posts" }));
  await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: /Threads/ }));
  await userEvent.keyboard("{Escape}");

  expect(await screen.findByRole("button", { name: "Import 1 post" })).toBeEnabled();
});

it("asks which number is the day when a file can be read both ways", async () => {
  await openFile("Date,Network,Text\n03/02/2099 09:00,X,Hello");

  expect(screen.getByText(/can be read both ways/)).toBeInTheDocument();
});

it("asks for the text when no column was recognized", async () => {
  await openFile(TWO_POSTS);
  await userEvent.click(screen.getByRole("button", { name: /Columns/ }));
  await userEvent.click(await screen.findByRole("combobox", { name: "Use Content as" }));
  await userEvent.click(await screen.findByRole("option", { name: "Don't import" }));

  expect(await screen.findByText(/Choose the column that holds the text/)).toBeInTheDocument();
});

it("says that a long file takes more than one import", async () => {
  await openFile(`${TWO_POSTS}\n2099-01-07 09:00,X,Third`);

  expect(await screen.findByRole("button", { name: "Import 2 posts" })).toBeInTheDocument();
  expect(screen.getByText(/Only the first 2 posts/)).toBeInTheDocument();
});

it("shows why an import could not start", async () => {
  await openFile(TWO_POSTS);
  setRouterErrors({ rows: "Your plan has 1 post left." });
  await userEvent.click(await screen.findByRole("button", { name: "Import 2 posts" }));

  expect(await screen.findByText("Your plan has 1 post left.")).toBeInTheDocument();
  // Without this, Inertia opens the page again and the file is gone.
  expect(router.post.mock.calls[0][2]).toMatchObject({ preserveState: "errors" });
});

it("lets the user try again when the check fails", async () => {
  request.mockRejectedValue(new Error("offline"));
  await openFile(TWO_POSTS);

  const retry = await screen.findByRole("button", { name: "Try again" });

  request.mockResolvedValue({ data: [] });
  await userEvent.click(retry);

  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Import 2 posts" })).toBeEnabled();
  });
});

it("explains why an Excel file can't be read", async () => {
  render(<ImportPosts space={space} accounts={{ data: accounts }} max_rows={2} recent={[]} />);

  await userEvent.upload(
    screen.getByLabelText("CSV file"),
    new File(["PK"], "calendar.xlsx", { type: "text/csv" }),
    { applyAccept: false },
  );

  expect(await screen.findByRole("alert")).toHaveTextContent(/CSV/);
});
