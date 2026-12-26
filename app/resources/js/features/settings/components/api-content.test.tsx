// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ConfirmationContext } from "@/shared/hooks/use-confirmation";
import { ApiContent } from "./api-content";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

const $fetch = vi.hoisted(() => {
  return vi.fn();
});

vi.mock("@/shared/lib/api", () => {
  return { $fetch };
});

const KEY = "7|zlf_realkeyvalue0000000000000000000000000abcde";
const MASKED = "7|zlf_••••••••••••••••••••••••abcde";

const writeText = vi.fn(() => {
  return Promise.resolve();
});

const APIKEY = {
  id: 7,
  masked: MASKED,
  created_at: "2026-08-01T10:00:00Z",
  last_used_at: null,
};

function renderContent(
  tokens: Array<{ id: number; name: string }> = [],
  apiKey: typeof APIKEY | null = APIKEY,
) {
  render(
    <ConfirmationContext.Provider
      value={() => {
        return Promise.resolve(true);
      }}
    >
      <ApiContent
        apiKey={apiKey}
        tokens={tokens.map((token) => {
          return {
            ...token,
            created_at: "2026-08-01T10:00:00Z",
            last_used_at: null,
          };
        })}
        apiUrl="https://zilfu.app/api"
      />
    </ConfirmationContext.Provider>,
  );

  const user = userEvent.setup();

  /** user-event installs its own clipboard on setup; ours has to land after it. */
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  $fetch.mockResolvedValue({
    id: 7,
    masked: MASKED,
    value: KEY,
    created_at: "2026-08-01T10:00:00Z",
    last_used_at: null,
  });
});

it("keeps the key masked until it is asked for", async () => {
  const user = renderContent();

  expect(screen.getByTestId("api-key-value")).toHaveValue(MASKED);
  expect($fetch).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "Reveal" }));

  expect($fetch).toHaveBeenCalledWith("/api-tokens/reveal", { method: "POST" });
  expect(screen.getByTestId("api-key-value")).toHaveValue(KEY);

  await user.click(screen.getByRole("button", { name: "Hide" }));

  expect(screen.getByTestId("api-key-value")).toHaveValue(MASKED);
});

it("shows the new key straight after a rotate", async () => {
  const user = renderContent();

  $fetch.mockResolvedValue({
    id: 8,
    masked: "8|zlf_••••••••••••••••••••••••zzzzz",
    value: "8|zlf_brandnewkey000000000000000000000000zzzzz",
    created_at: "2026-08-21T10:00:00Z",
    last_used_at: null,
  });

  await user.click(screen.getByRole("button", { name: "Rotate" }));

  expect($fetch).toHaveBeenCalledWith("/api-tokens/rotate", { method: "POST" });
  expect(screen.getByTestId("api-key-value")).toHaveValue(
    "8|zlf_brandnewkey000000000000000000000000zzzzz",
  );
});

/**
 * Signup mints the key and a migration backfilled the rest, so an account with
 * none is the case both missed. The screen has to stay usable anyway: reading
 * the key is what mints it, so Reveal is the way back to a working state.
 */
it("stays usable for an account that has no key on record", async () => {
  const user = renderContent([], null);

  expect(screen.getByText(/No key yet/)).toBeInTheDocument();
  expect($fetch).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "Reveal" }));

  expect($fetch).toHaveBeenCalledWith("/api-tokens/reveal", { method: "POST" });
  expect(screen.getByTestId("api-key-value")).toHaveValue(KEY);
  /** The record arrived with it, so the card stops saying there is none. */
  expect(screen.queryByText(/No key yet/)).not.toBeInTheDocument();
});

/** Nothing to paste yet, so the field says what belongs there instead. */
it("shows a placeholder when there is no key", () => {
  renderContent([], null);

  expect(screen.getByTestId("api-key-value")).toHaveValue("<your-api-key>");
});

it("copies a request that runs as pasted, key and all", async () => {
  const user = renderContent();

  await user.click(screen.getByRole("button", { name: "Copy Example request" }));

  expect(writeText).toHaveBeenCalledWith(
    expect.stringContaining("curl https://zilfu.app/api/spaces"),
  );
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining(`Bearer ${KEY}`));
});

it("copies the base URL without reaching for the key", async () => {
  const user = renderContent();

  await user.click(screen.getByRole("button", { name: "Copy Base URL" }));

  expect(writeText).toHaveBeenCalledWith("https://zilfu.app/api");
  expect($fetch).not.toHaveBeenCalled();
});

/** Unlike the terminal snippets, this one is going into a file someone commits. */
it("keeps the key out of the SDK snippet", async () => {
  const user = renderContent();

  await user.click(screen.getByRole("button", { name: "Copy SDK example" }));

  const [copied] = writeText.mock.lastCall as unknown as [string];

  expect(copied).toContain('baseUrl: "https://zilfu.app/api"');
  expect(copied).toContain("process.env.ZILFU_TOKEN");
  expect(copied).not.toContain(KEY);
  expect($fetch).not.toHaveBeenCalled();
});

it("folds extra tokens away behind a disclosure", async () => {
  const user = renderContent([{ id: 2, name: "CI" }]);

  expect(screen.queryByLabelText("Token Name")).not.toBeInTheDocument();
  expect(screen.queryByText("CI")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /Additional tokens/ }));

  expect(screen.getByLabelText("Token Name")).toBeInTheDocument();
  expect(screen.getByText("CI")).toBeInTheDocument();
});
