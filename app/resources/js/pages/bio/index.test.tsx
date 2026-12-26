// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TooltipProvider } from "@zilfu/design/tooltip";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConfirmationProvider } from "@/components/confirmation-provider";
import type { BioBlock, BioPage, BioThemeOption } from "@/features/bio";
import type { Account } from "@/shared/types";
import { formRequests, resetInertia, router, setPageProps, setRouterErrors } from "@/test/inertia";
import Bio from "./index";

vi.mock("@inertiajs/react", async () => {
  return await import("@/test/inertia");
});

beforeEach(() => {
  setPageProps({
    auth: { user: { id: 1, name: "Ada" }, spaces: [{ id: 1, name: "Atlas Coffee" }] },
    current_space_id: 1,
  });
});

afterEach(() => {
  // Before the reset, because closing the page saves what is left.
  cleanup();
  resetInertia();
  vi.useRealTimers();
});

const minimal = {
  value: "minimal",
  label: "Minimal",
  description: "Clean",
  settings: {
    colors: {
      bg: "#fafafa",
      text: "#171717",
      btn_bg: "#ffffff",
      btn_text: "#171717",
      btn_border: "#000000",
    },
    btn_radius: "rounded",
    font: "inter",
  },
} satisfies BioThemeOption;

const bold = {
  ...minimal,
  value: "bold",
  label: "Bold",
  settings: { ...minimal.settings, btn_radius: "sharp" },
} satisfies BioThemeOption;

const bioPage: BioPage = {
  id: 3,
  slug: "atlas",
  title: "Atlas",
  description: null,
  avatar: null,
  theme: "minimal",
  settings: minimal.settings,
  is_enabled: true,
  public_url: "https://app.example.com/u/atlas",
  created_at: "2026-12-01",
  updated_at: "2026-12-01",
};

const link: BioBlock = {
  id: 11,
  type: "link",
  content: { label: "Shop", url: "https://example.com/shop" },
  sort_order: 1,
  is_visible: true,
  media: [],
};

const socialIcons: BioBlock = {
  id: 10,
  type: "social_icons",
  content: { links: [{ platform: "x", url: "https://www.x.com/atlas", account_id: null }] },
  sort_order: 0,
  is_visible: true,
  media: [],
};

function account(id: number, social: string, profile_url: string): Account {
  return {
    id,
    social,
    profile_url,
    display_name: "Atlas",
    handler: "atlas",
    avatar: null,
    is_active: true,
    quota_parked_at: null,
    disconnected_at: null,
  } as Account;
}

function renderBio(props: Partial<ComponentProps<typeof Bio>> = {}) {
  return render(
    <ConfirmationProvider>
      <TooltipProvider>
        <Bio
          bioPage={bioPage}
          addressPrefix="app.example.com/u/"
          accounts={{ data: [] }}
          blocks={{ data: [link] }}
          themes={[minimal, bold]}
          fonts={[
            { value: "inter", label: "Inter", family: "Inter", bunny: "inter:400" },
            { value: "oswald", label: "Oswald", family: "Oswald", bunny: "oswald:400" },
          ]}
          {...props}
        />
      </TooltipProvider>
    </ConfirmationProvider>,
  );
}

/** Get the attributes sent by each save of the page, oldest first. */
function saves() {
  return router.put.mock.calls
    .filter(([url]) => {
      return url === "/spaces/1/bio";
    })
    .map(([, data]) => {
      return data;
    });
}

async function openSection(user: ReturnType<typeof userEvent.setup>, name: string) {
  const sections = screen.getByRole("navigation", { name: "Link in Bio sections" });

  await user.click(within(sections).getByRole("button", { name }));
}

/** The same without a wait, for the tests with fake timers. */
function showSection(name: string) {
  const sections = screen.getByRole("navigation", { name: "Link in Bio sections" });

  fireEvent.click(within(sections).getByRole("button", { name }));
}

it("creates a page from the workspace's name", async () => {
  const user = userEvent.setup();

  renderBio({ bioPage: null });

  expect(screen.getByLabelText("Address")).toHaveValue("atlas-coffee");

  await user.click(screen.getByRole("button", { name: "Bold" }));
  await user.click(screen.getByRole("button", { name: "Create page" }));

  expect(formRequests).toEqual([
    {
      method: "post",
      url: "/spaces/1/bio",
      data: { slug: "atlas-coffee", title: "Atlas Coffee", theme: "bold" },
    },
  ]);
});

it("needs a whole address to create a page", async () => {
  const user = userEvent.setup();

  renderBio({ bioPage: null });

  await user.clear(screen.getByLabelText("Address"));
  await user.type(screen.getByLabelText("Address"), "My brand-");

  expect(screen.getByLabelText("Address")).toHaveValue("mybrand-");
  expect(screen.getByRole("button", { name: "Create page" })).toBeDisabled();
});

it("saves the texts after a pause, and shows them in the preview", () => {
  vi.useFakeTimers();
  renderBio();
  showSection("Profile");

  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Atlas Bar" } });
  fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Coffee" } });

  expect(saves()).toEqual([]);
  expect(
    within(screen.getByRole("complementary", { name: "Preview" })).getByText("Atlas Bar"),
  ).toBeInTheDocument();

  act(() => {
    vi.advanceTimersByTime(500);
  });

  expect(saves()).toEqual([{ title: "Atlas Bar", description: "Coffee" }]);
  expect(screen.getByText("Saved")).toBeInTheDocument();
});

it("saves what is left when the page is closed", () => {
  const { unmount } = renderBio();

  showSection("Profile");
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Atlas Bar" } });
  unmount();

  expect(saves()).toEqual([{ title: "Atlas Bar" }]);
});

it("tries a failed save again with the next change", () => {
  vi.useFakeTimers();
  setRouterErrors({ title: "Too long." });
  renderBio();
  showSection("Profile");

  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Atlas Bar" } });
  fireEvent.blur(screen.getByLabelText("Name"));

  expect(screen.getByText("Not saved")).toBeInTheDocument();
  expect(screen.getByText("Too long.")).toBeInTheDocument();

  setRouterErrors({});
  fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Coffee" } });
  fireEvent.blur(screen.getByLabelText("Description"));

  expect(saves().at(-1)).toEqual({ title: "Atlas Bar", description: "Coffee" });
  expect(screen.queryByText("Too long.")).not.toBeInTheDocument();
});

it("sends one save at a time, and a theme before the changes to it", () => {
  renderBio();

  // The first save stays open.
  router.put.mockImplementationOnce(() => {});

  vi.useFakeTimers();
  showSection("Colours");
  fireEvent.click(screen.getByRole("button", { name: "Pill" }));
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(saves()).toHaveLength(1);

  showSection("Theme");
  fireEvent.click(screen.getByRole("button", { name: "Bold" }));
  showSection("Colours");
  fireEvent.click(screen.getByRole("button", { name: "Pill" }));
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(saves()).toHaveLength(1);

  act(() => {
    const options = router.put.mock.calls[0][2];

    options?.onSuccess?.();
    options?.onFinish?.();
  });

  expect(saves().slice(1)).toEqual([
    { theme: "bold" },
    { settings: { ...bold.settings, btn_radius: "pill" } },
  ]);
});

it("doesn't keep trying a save that fails", () => {
  renderBio();

  setRouterErrors({ theme: "Unknown." });
  router.put.mockImplementationOnce(() => {});
  showSection("Theme");
  fireEvent.click(screen.getByRole("button", { name: "Bold" }));
  showSection("Colours");
  fireEvent.click(screen.getByRole("button", { name: "Pill" }));
  act(() => {
    router.put.mock.calls[0][2]?.onFinish?.();
  });

  expect(saves()).toHaveLength(1);
  expect(screen.getByText("Not saved")).toBeInTheDocument();
});

it("only saves a typed color once it is one", () => {
  renderBio();
  showSection("Colours");

  const field = screen.getByLabelText("Background hex value");

  vi.useFakeTimers();
  fireEvent.change(field, { target: { value: "#12" } });
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(field).toHaveValue("#12");
  expect(saves()).toEqual([]);

  fireEvent.change(field, { target: { value: "#123456" } });
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(saves()).toMatchObject([{ settings: { colors: { bg: "#123456" } } }]);

  fireEvent.change(field, { target: { value: "#1234" } });
  fireEvent.blur(field);
  expect(field).toHaveValue("#123456");
});

it("adds a link typed without its scheme", async () => {
  const user = userEvent.setup();

  renderBio();
  await user.click(screen.getByRole("button", { name: "Add" }));
  await user.click(screen.getByRole("menuitem", { name: "Link" }));

  const dialog = within(screen.getByRole("dialog"));

  expect(dialog.getByRole("button", { name: "Add link" })).toBeDisabled();
  await user.type(dialog.getByLabelText("Text"), "Menu");
  await user.type(dialog.getByLabelText("Link"), "example.com/menu{Enter}");

  expect(router.post).toHaveBeenCalledExactlyOnceWith(
    "/spaces/1/bio/blocks",
    { type: "link", content: { label: "Menu", url: "https://example.com/menu" } },
    expect.anything(),
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("says why the server refuses a block, and keeps what was typed", async () => {
  const user = userEvent.setup();

  setRouterErrors({ "content.url": "This URL is not from a supported provider." });
  renderBio();
  await user.click(screen.getByRole("button", { name: "Add" }));
  await user.click(screen.getByRole("menuitem", { name: "Embed" }));
  await user.type(screen.getByLabelText("Link"), "example.com{Enter}");

  expect(screen.getByText(/not from a supported provider/)).toBeInTheDocument();
  expect(screen.getByLabelText("Link")).toHaveValue("https://example.com");
});

it("changes a link", async () => {
  const user = userEvent.setup();

  renderBio();
  await user.click(screen.getByRole("button", { name: "Edit Shop" }));
  await user.type(screen.getByLabelText("Text"), " now{Enter}");

  expect(router.put).toHaveBeenCalledExactlyOnceWith(
    "/spaces/1/bio/blocks/11",
    { content: { label: "Shop now", url: "https://example.com/shop" } },
    expect.anything(),
  );
});

it("asks before it deletes a block", async () => {
  const user = userEvent.setup();

  renderBio();
  await user.click(screen.getByRole("button", { name: "More for Shop" }));
  await user.click(screen.getByRole("menuitem", { name: "Delete" }));
  expect(router.delete).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(router.delete).toHaveBeenCalledWith("/spaces/1/bio/blocks/11", expect.anything());
});

it("hides a block without deleting it", async () => {
  const user = userEvent.setup();

  renderBio();
  await user.click(screen.getByRole("switch", { name: "Show Shop" }));

  expect(router.put).toHaveBeenCalledWith(
    "/spaces/1/bio/blocks/11",
    { is_visible: false },
    expect.anything(),
  );
});

it("leaves hidden blocks out of the preview", () => {
  renderBio({
    blocks: { data: [link, { ...link, id: 12, content: { label: "Hours" }, is_visible: false }] },
  });

  const preview = within(screen.getByRole("complementary", { name: "Preview" }));

  expect(preview.getByText("Shop")).toBeInTheDocument();
  expect(preview.queryByText("Hours")).not.toBeInTheDocument();
});

it("shows and hides the icons of the connected accounts", async () => {
  const user = userEvent.setup();

  renderBio({
    blocks: { data: [socialIcons] },
    accounts: {
      data: [
        account(1, "x", "https://x.com/atlas"),
        account(2, "threads", "https://www.threads.com/@atlas"),
      ],
    },
  });

  await openSection(user, "Profile");

  // The same profile, although the icon was added by hand.
  expect(screen.getByRole("switch", { name: /^Show @atlas on X/ })).toBeChecked();

  await user.click(screen.getByRole("switch", { name: "Show @atlas on Threads" }));
  expect(router.put).toHaveBeenLastCalledWith(
    "/spaces/1/bio/blocks/10",
    {
      content: {
        links: [
          { platform: "x", url: "https://www.x.com/atlas", account_id: null },
          { platform: "threads", url: "https://www.threads.com/@atlas", account_id: 2 },
        ],
      },
    },
    expect.anything(),
  );

  await user.click(screen.getByRole("switch", { name: /^Show @atlas on X/ }));
  expect(router.put).toHaveBeenLastCalledWith(
    "/spaces/1/bio/blocks/10",
    {
      content: {
        links: [{ platform: "threads", url: "https://www.threads.com/@atlas", account_id: 2 }],
      },
    },
    expect.anything(),
  );
});

it("adds, changes and removes a social icon", async () => {
  const user = userEvent.setup();

  renderBio({ blocks: { data: [socialIcons] } });
  await openSection(user, "Profile");

  await user.click(screen.getByRole("button", { name: "Add a social icon" }));
  await user.type(screen.getByLabelText("Link"), "example.com{Enter}");
  expect(router.put).toHaveBeenLastCalledWith(
    "/spaces/1/bio/blocks/10",
    {
      content: {
        links: [
          { platform: "x", url: "https://www.x.com/atlas", account_id: null },
          { platform: "website", url: "https://example.com", account_id: null },
        ],
      },
    },
    expect.anything(),
  );

  await user.click(screen.getByRole("button", { name: /^More for X/ }));
  await user.click(screen.getByRole("menuitem", { name: "Edit" }));
  await user.clear(screen.getByLabelText("Link"));
  await user.type(screen.getByLabelText("Link"), "x.com/atlasbar{Enter}");
  expect(router.put).toHaveBeenLastCalledWith(
    "/spaces/1/bio/blocks/10",
    {
      content: {
        links: [
          { platform: "x", url: "https://x.com/atlasbar", account_id: null },
          { platform: "website", url: "https://example.com", account_id: null },
        ],
      },
    },
    expect.anything(),
  );

  await user.click(screen.getByRole("button", { name: /^More for X/ }));
  await user.click(screen.getByRole("menuitem", { name: "Remove" }));
  expect(screen.queryByRole("button", { name: /^More for X/ })).not.toBeInTheDocument();
});

it("changes the address", async () => {
  const user = userEvent.setup();

  renderBio();
  await openSection(user, "Address");
  await user.click(screen.getByRole("button", { name: "Change address" }));

  const dialog = within(screen.getByRole("dialog"));

  expect(dialog.getByRole("button", { name: "Change address" })).toBeDisabled();
  await user.type(dialog.getByLabelText("Address"), "-bar{Enter}");

  expect(formRequests).toEqual([
    { method: "put", url: "/spaces/1/bio", data: { slug: "atlas-bar" } },
  ]);
});

it("shuffles the look, and undoes it", () => {
  vi.useFakeTimers();
  renderBio();
  showSection("Theme");

  fireEvent.click(screen.getByRole("button", { name: "Surprise me" }));
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(saves()).toHaveLength(1);
  expect(saves()[0]).not.toMatchObject({ settings: { colors: { bg: "#fafafa" } } });

  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(saves().at(-1)).toEqual({ settings: minimal.settings });
  expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
});

it("undoes a theme together with the changes it replaced", () => {
  vi.useFakeTimers();
  renderBio();

  showSection("Font");
  fireEvent.click(screen.getByRole("button", { name: "Oswald" }));
  showSection("Theme");
  fireEvent.click(screen.getByRole("button", { name: "Bold" }));
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  act(() => {
    vi.advanceTimersByTime(500);
  });

  expect(saves().slice(-2)).toEqual([
    { theme: "minimal" },
    { settings: { ...minimal.settings, font: "oswald" } },
  ]);
});

it("publishes the page, and only then links to it", async () => {
  const user = userEvent.setup();

  renderBio({ bioPage: { ...bioPage, is_enabled: false } });

  expect(screen.queryByRole("link", { name: "Open page" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Publish" }));
  expect(saves()).toEqual([{ is_enabled: true }]);

  await openSection(user, "Address");
  expect(screen.queryByRole("button", { name: "Copy address" })).not.toBeInTheDocument();
});

it("links to a published page, and takes it offline", async () => {
  const user = userEvent.setup();

  renderBio();
  expect(screen.getByRole("link", { name: "Open page" })).toHaveAttribute(
    "href",
    bioPage.public_url,
  );

  await openSection(user, "Address");
  await user.click(screen.getByRole("switch", { name: "Published" }));
  expect(saves()).toEqual([{ is_enabled: false }]);
});
