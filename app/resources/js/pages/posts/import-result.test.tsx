// @vitest-environment jsdom
import { usePoll } from "@inertiajs/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ConfirmationProvider } from "@/components/confirmation-provider";
import type { CsvImportNote, CsvImportSummary } from "@/features/posts";
import type { Space } from "@/shared/types";
import { resetInertia, router, setPageProps } from "@/test/inertia";
import ImportResult from "./import-result";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

const space: Space = { id: 3, name: "Acme" };
const stop = vi.fn();

const running: CsvImportSummary = {
  id: 7,
  file_name: "calendar.csv",
  created_at: "2027-01-01T00:00:00Z",
  finished: false,
  total: 4,
  imported: 1,
  failed: 1,
};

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

function show(summary: CsvImportSummary, notes: CsvImportNote[] = []) {
  return render(
    <ConfirmationProvider>
      <ImportResult space={space} import={summary} notes={notes} />
    </ConfirmationProvider>,
  );
}

beforeEach(() => {
  resetInertia();
  stop.mockReset();
  vi.mocked(usePoll).mockReset();
  vi.mocked(usePoll).mockReturnValue({ start: vi.fn(), stop } as never);
  signIn(["create_posts", "delete_posts"]);
});

it("shows how far the import is, and keeps asking", () => {
  show(running);

  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "2");
  expect(vi.mocked(usePoll).mock.calls[0][2]).toEqual({ autoStart: true });
  expect(stop).not.toHaveBeenCalled();
});

it("shows the rows that were not imported once it is finished", () => {
  show({ ...running, finished: true, imported: 3 }, [
    { id: 1, line: 5, failed: true, content: "Hello", message: "Its link has stopped working." },
  ]);

  expect(screen.getByText("posts imported").parentElement).toHaveTextContent("3 posts imported");
  expect(screen.getByText("1 post was not imported")).toBeInTheDocument();
  expect(screen.getByText("Its link has stopped working.")).toBeInTheDocument();
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  expect(stop).toHaveBeenCalled();
});

it("undoes the import after a confirmation", async () => {
  show({ ...running, finished: true });
  await userEvent.click(screen.getByRole("button", { name: "Undo import" }));
  expect(router.delete).not.toHaveBeenCalled();

  const dialog = await screen.findByRole("alertdialog");

  await userEvent.click(
    [...dialog.querySelectorAll("button")].find((button) => {
      return button.textContent === "Undo import";
    })!,
  );

  expect(router.delete).toHaveBeenCalledWith("/spaces/3/csv-imports/7");
});

it("offers no undo to people who can't delete posts", () => {
  signIn(["create_posts"]);
  show({ ...running, finished: true });

  expect(screen.queryByRole("button", { name: "Undo import" })).not.toBeInTheDocument();
});
