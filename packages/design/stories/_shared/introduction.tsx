import type * as React from "react";

type Category = { name: string; description: string; items: Array<[string, string]> };

const categories: Category[] = [
  {
    name: "Foundations",
    description: "The tokens everything else is built from.",
    items: [
      ["Colors", "foundations-colors--docs"],
      ["Typography", "foundations-typography--docs"],
      ["Radius", "foundations-radius--docs"],
      ["Elevation", "foundations-elevation--docs"],
    ],
  },
  {
    name: "Actions",
    description: "Things people click to make something happen.",
    items: [
      ["Button", "actions-button--docs"],
      ["Toggle", "actions-toggle--docs"],
      ["Toggle group", "actions-toggle-group--docs"],
    ],
  },
  {
    name: "Forms",
    description: "Fields, choices and the labels that explain them.",
    items: [
      ["Input", "forms-input--docs"],
      ["Textarea", "forms-textarea--docs"],
      ["Select", "forms-select--docs"],
      ["Checkbox", "forms-checkbox--docs"],
      ["Radio group", "forms-radio-group--docs"],
      ["Switch", "forms-switch--docs"],
      ["Field", "forms-field--docs"],
    ],
  },
  {
    name: "Dates",
    description: "Picking days, ranges and times for the calendar.",
    items: [
      ["Calendar", "dates-calendar--docs"],
      ["Date range picker", "dates-date-range-picker--docs"],
      ["Date time picker", "dates-date-time-picker--docs"],
    ],
  },
  {
    name: "Overlays",
    description: "Content that floats above the page.",
    items: [
      ["Dialog", "overlays-dialog--docs"],
      ["Sheet", "overlays-sheet--docs"],
      ["Popover", "overlays-popover--docs"],
      ["Dropdown menu", "overlays-dropdown-menu--docs"],
      ["Command", "overlays-command--docs"],
      ["Tooltip", "overlays-tooltip--docs"],
    ],
  },
  {
    name: "Feedback",
    description: "Telling people what happened and what's next.",
    items: [
      ["Alert", "feedback-alert--docs"],
      ["Toast", "feedback-toast--docs"],
      ["Empty", "feedback-empty--docs"],
      ["Skeleton", "feedback-skeleton--docs"],
    ],
  },
  {
    name: "Data display",
    description: "Posts, people and numbers.",
    items: [
      ["Card", "data-display-card--docs"],
      ["Table", "data-display-table--docs"],
      ["Chart", "data-display-chart--docs"],
      ["Badge", "data-display-badge--docs"],
      ["Avatar", "data-display-avatar--docs"],
    ],
  },
  {
    name: "Layout",
    description: "Structure inside a page.",
    items: [
      ["Tabs", "layout-tabs--docs"],
      ["Separator", "layout-separator--docs"],
      ["Scroll area", "layout-scroll-area--docs"],
      ["Collapsible", "layout-collapsible--docs"],
    ],
  },
];

function DocLink({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <a
      href={`?path=/docs/${id}`}
      target="_top"
      className="text-sm rounded-md text-foreground underline decoration-foreground/20 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
    >
      {children}
    </a>
  );
}

export function CategoryGrid() {
  return (
    <div className="gap-3 sm:grid-cols-2 grid">
      {categories.map((category) => {
        return (
          <div
            key={category.name}
            className="gap-3 p-5 shadow-xs flex flex-col rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10"
          >
            <div className="gap-1 flex flex-col">
              <span className="text-base font-semibold tracking-tight">{category.name}</span>
              <span className="text-sm text-muted-foreground">{category.description}</span>
            </div>
            <div className="gap-x-4 gap-y-1.5 flex flex-wrap">
              {category.items.map(([name, id]) => {
                return (
                  <DocLink key={id} id={id}>
                    {name}
                  </DocLink>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const principles = [
  {
    title: "Calm by default",
    body: "A soft grey canvas, white panels and one blue. Colour is spent on the main action and on what needs attention.",
  },
  {
    title: "Hierarchy from restraint",
    body: "Three weights and two text colours. Titles are semibold, labels medium, everything else regular.",
  },
  {
    title: "Tokens, not values",
    body: "Components ask for roles like bg-card and rounded-lg, so light, dark and future themes come for free.",
  },
];

export function Principles() {
  return (
    <div className="gap-3 sm:grid-cols-3 grid">
      {principles.map((item, index) => {
        return (
          <div
            key={item.title}
            className="gap-2 p-5 shadow-xs flex flex-col rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10"
          >
            <span className="text-xs text-muted-foreground tabular-nums">0{index + 1}</span>
            <span className="text-base font-semibold tracking-tight">{item.title}</span>
            <span className="text-sm text-muted-foreground">{item.body}</span>
          </div>
        );
      })}
    </div>
  );
}
