// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ConfirmationContext } from "@/shared/hooks/use-confirmation";
import { resetInertia, router } from "@/test/inertia";
import type { ConnectedAssistant } from "../types";
import { AiAgentsContent } from "./ai-agents-content";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

const URL = "https://zilfu.app/mcp/social-media";

const writeText = vi.fn(() => {
  return Promise.resolve();
});

const confirm = vi.fn(() => {
  return Promise.resolve(true);
});

function renderContent(assistants: ConnectedAssistant[] = []) {
  render(
    <ConfirmationContext.Provider value={confirm}>
      <AiAgentsContent assistants={assistants} mcpUrl={URL} />
    </ConfirmationContext.Provider>,
  );

  const user = userEvent.setup();

  /** user-event installs its own clipboard on setup; ours has to land after it. */
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetInertia();
});

it("offers Claude and ChatGPT the address and nothing else", async () => {
  const user = renderContent();

  await user.click(screen.getByRole("button", { name: "Copy address" }));

  expect(writeText).toHaveBeenCalledWith(URL);
  expect(screen.queryByRole("button", { name: "Copy Claude setup" })).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /^ChatGPT/ }));

  expect(screen.getByText(/keep OAuth/)).toBeInTheDocument();
});

it("copies a setup that signs in instead of carrying a key", async () => {
  const user = renderContent();

  await user.click(screen.getByRole("button", { name: /^Claude Code/ }));
  await user.click(screen.getByRole("button", { name: "Copy Claude Code setup" }));

  expect(writeText).toHaveBeenCalledWith(
    `claude mcp add --transport http zilfu ${URL}\nclaude mcp login zilfu`,
  );
});

it("signs the CLI in through the browser", async () => {
  const user = renderContent();

  await user.click(screen.getByRole("button", { name: /^Zilfu CLI/ }));
  await user.click(screen.getByRole("button", { name: "Copy CLI" }));

  expect(writeText).toHaveBeenCalledWith("npx @zilfu/cli login --web");
});

it("disconnects one assistant once the person confirms", async () => {
  const user = renderContent([
    { id: "client-1", name: "Claude", last_used_at: "2026-12-26T10:00:00Z" },
    { id: "client-2", name: "ChatGPT", last_used_at: "2026-12-25T10:00:00Z" },
  ]);

  await user.click(screen.getByRole("button", { name: /^ChatGPT/ }));

  confirm.mockResolvedValueOnce(false);
  await user.click(screen.getByRole("button", { name: "Disconnect ChatGPT" }));

  expect(router.delete).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "Disconnect ChatGPT" }));

  expect(router.delete).toHaveBeenCalledWith("/connected-assistants/client-2", {
    preserveScroll: true,
  });
});

function rows() {
  return within(screen.getByRole("list", { name: "Assistants" }))
    .getAllByRole("button", { expanded: false })
    .map((row) => {
      return row.textContent;
    });
}

/** Setting one up is what a person with nothing connected came for. */
it("opens on the first setup until something is connected", () => {
  const { unmount } = render(<AiAgentsContent assistants={[]} mcpUrl={URL} />);

  expect(screen.getByRole("button", { name: "Copy address" })).toBeInTheDocument();

  unmount();
  renderContent([{ id: "client-1", name: "Claude", last_used_at: "2026-12-26T10:00:00Z" }]);

  expect(screen.queryByRole("button", { name: "Copy address" })).not.toBeInTheDocument();
});

it("lists each assistant once, the connected ones first", () => {
  renderContent([
    { id: "client-1", name: "Claude Code (zilfu)", last_used_at: "2026-12-26T10:00:00Z" },
    { id: "client-2", name: "Claude Code (zilfu)", last_used_at: "2026-12-25T10:00:00Z" },
    { id: "client-3", name: "Raycast", last_used_at: "2026-12-24T10:00:00Z" },
  ]);

  const names = rows();

  expect(names).toHaveLength(9);
  expect(names[0]).toMatch(/^Claude CodeTerminalConnected/);
  expect(names[1]).toMatch(/^RaycastConnected/);
  expect(names[2]).toBe("ClaudeWeb, desktop and phoneConnect");
});

it("disconnects each computer of one assistant on its own", async () => {
  const user = renderContent([
    { id: "client-1", name: "Claude Code (zilfu)", last_used_at: "2026-12-26T10:00:00Z" },
    { id: "client-2", name: "Claude Code (zilfu)", last_used_at: "2026-12-25T10:00:00Z" },
  ]);

  await user.click(screen.getByRole("button", { name: /^Claude Code/ }));
  await user.click(screen.getAllByRole("button", { name: /^Disconnect/ })[1]);

  expect(router.delete).toHaveBeenCalledWith("/connected-assistants/client-2", {
    preserveScroll: true,
  });
});

it("copies a prompt to start with", async () => {
  const user = renderContent();

  await user.click(screen.getByRole("button", { name: /^Copy: What goes out this week/ }));

  expect(writeText).toHaveBeenCalledWith(
    "What goes out this week, and which posting times are still free?",
  );
});
