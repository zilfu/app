// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { SpaceIds } from "../types";
import { spaceAccessLabel, SpaceAccessSelect } from "./space-access";

const spaces = [
  { id: 1, name: "Bakery" },
  { id: 2, name: "Florist" },
  { id: 3, name: "Gym" },
];

async function open(value: SpaceIds, options = spaces) {
  const onChange = vi.fn();
  const user = userEvent.setup();

  render(<SpaceAccessSelect spaces={options} value={value} onChange={onChange} />);
  await user.click(screen.getByRole("combobox", { name: "Workspaces" }));

  return { onChange, user };
}

it("names what someone can open", () => {
  expect(spaceAccessLabel(null, spaces)).toBe("All workspaces");
  expect(spaceAccessLabel([2], spaces)).toBe("Florist");
  expect(spaceAccessLabel([1, 3], spaces)).toBe("Bakery, Gym");
  expect(spaceAccessLabel([], spaces)).toBe("No workspaces");
});

it("limits someone to several workspaces as one change", async () => {
  const { onChange, user } = await open(null);

  await user.click(screen.getByRole("option", { name: "Bakery" }));
  await user.click(screen.getByRole("option", { name: "Gym" }));
  expect(onChange).not.toHaveBeenCalled();
  await user.keyboard("{Escape}");

  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith([1, 3]);
});

it("gives someone every workspace again", async () => {
  const { onChange, user } = await open([1]);

  await user.click(screen.getByRole("option", { name: "All workspaces" }));
  await user.keyboard("{Escape}");

  expect(onChange).toHaveBeenCalledWith(null);
});

it("keeps the last workspace, and says nothing without a change", async () => {
  const { onChange, user } = await open([1]);

  await user.click(screen.getByRole("option", { name: "Bakery" }));
  await user.keyboard("{Escape}");

  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByRole("combobox", { name: "Workspaces" })).toHaveTextContent("Bakery");
});

it("has a search field for a long list", async () => {
  const many = Array.from({ length: 12 }, (_, index) => {
    return { id: index + 1, name: `Client ${index + 1}` };
  });

  const { onChange, user } = await open(null, many);

  await user.type(screen.getByPlaceholderText("Search workspaces…"), "Client 12");
  await user.click(screen.getByRole("option", { name: "Client 12" }));
  await user.keyboard("{Escape}");

  expect(onChange).toHaveBeenCalledWith([12]);
});
