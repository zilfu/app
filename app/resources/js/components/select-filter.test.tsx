// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { ClockIcon } from "lucide-react";
import { expect, it } from "vitest";
import { MultiSelectFilter } from "./multi-select-filter";
import { SingleSelectFilter } from "./single-select-filter";

/**
 * Both filters sit in toolbars beside outline buttons. A trigger without the
 * border and fill reads as loose text next to them, so the two share that variant.
 */
it("draws both filter triggers as outline buttons", () => {
  render(
    <>
      <MultiSelectFilter
        options={[{ value: "1", label: "Atlas Coffee" }]}
        selected={[]}
        onChange={() => {}}
        allLabel="All accounts"
        noun="accounts"
      />
      <SingleSelectFilter
        options={[{ value: "all", label: "Any activity" }]}
        value="all"
        onChange={() => {}}
        icon={ClockIcon}
        label="Filter by activity"
      />
    </>,
  );

  expect(screen.getByRole("button", { name: "All accounts" })).toHaveAttribute(
    "data-variant",
    "outline",
  );
  expect(screen.getByRole("button", { name: "Filter by activity" })).toHaveAttribute(
    "data-variant",
    "outline",
  );
});
