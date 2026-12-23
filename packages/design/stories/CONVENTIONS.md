# Story and component conventions

How the Zilfu components are styled, and how their Storybook stories are written. Read this before adding a component or a story.

## The visual system

### Surfaces

Light mode is elevation-inverted: the canvas (`bg-background`) is a soft grey, and everything that sits on it is white.

| Role           | Class              | Used by                                                                                   |
| -------------- | ------------------ | ----------------------------------------------------------------------------------------- |
| Canvas         | `bg-background`    | The page, Storybook's canvas                                                              |
| Raised control | `bg-card`          | Input, Textarea, Input group, Select trigger, outline Button, Checkbox, Radio, active Tab |
| Container      | `bg-card`          | Card, Alert, Table wrapper, Surface                                                       |
| Overlay        | `bg-popover`       | Popover, Dropdown menu, Hover card, Command, Dialog, Alert dialog, Sheet                  |
| Recessed       | `bg-muted`         | Tabs list, hovered and selected rows                                                      |
| Placeholder    | `bg-foreground/10` | Skeleton: a tint, so it shows on white panels and on the canvas alike                     |

Never put a panel in `bg-background`: on the grey canvas it disappears. In dark mode, fields use `dark:bg-input/30`.

### Radius

One radius carries the system: 7px, the `--radius` token. Controls, panels and surfaces all use it, so `rounded-lg` and `rounded-xl` both resolve to 7px.

| Role                 | Class          | Size                                                                                                           |
| -------------------- | -------------- | -------------------------------------------------------------------------------------------------------------- |
| Everything           | `rounded-lg`   | 7px: Button, Toggle, Input, Textarea, Select, date pickers, Popover, Dropdown menu, Card, Alert, Dialog, Sheet |
| Items inside a panel | `rounded-sm`   | 4px: menu, command and Select items. Panels inset their items 3px, so the corners run parallel                 |
| Pills                | `rounded-full` | Badge, Avatar, Switch                                                                                          |

Nested corners are concentric: an item's radius is its panel's radius minus the gap between them, so the curves run parallel. Joined items, such as tab triggers and toggle group items, share the outer 7px corners instead.

### Elevation

All surfaces share one hairline, `ring-1 ring-foreground/10`. The shadow shows how far a surface floats above the page.

| Level          | Shadow                                                             | Used by                                         |
| -------------- | ------------------------------------------------------------------ | ----------------------------------------------- |
| 1, on the page | `shadow-xs`                                                        | Card, Alert                                     |
| 1, ledge       | `shadow-ledge`, `shadow-ledge-primary`, `shadow-ledge-destructive` | Buttons: a 2px darker edge below                |
| 2, floating    | `shadow-lg`                                                        | Popover, Dropdown menu, Hover card, Select list |
| 3, modal       | `shadow-xl`                                                        | Dialog, Alert dialog, Sheet                     |

### Buttons

Buttons stand on a 2px "ledge", a darker shade of themselves just below, and sink onto it when pressed (`translate-y-[2px]`, ledge removed). In dark, neutral ledges are a light `white/10` since a darker edge vanishes on the near-black page. Select and the date pickers open a menu, so they are outline buttons sized like fields (Button heights, 7px corners, regular weight): same border, ledge, press and focus as buttons; while open they stay pressed down. Toggles use the same construction: outline toggles are outline buttons, default toggles are ghost buttons, and "on" is the selected look (below). A joined outline Toggle group is one bar on one shared ledge. A default (ghost) group is a row of ghost toggles, each behaving on its own. Fields (Input, Textarea, Input group) share the same edge: `border-input` (15% ink, like outline buttons), white fill and the 2px `shadow-ledge`, so every control in a form reads as one family. They do not sink when clicked, since you type into them rather than press them. Calendar days are ghost buttons: hover lifts them onto a ledge, the selected day (and range ends) is a primary button, today is tinted like a secondary button, and the range between sits on a muted band. Date range presets are toggles. Tabs are a joined bar, like the joined outline Toggle group: one raised outline bar on a shared ledge, segments split by hairlines. One neutral selected look marks "the current one": the active tab, an "on" toggle, the current page, the active date preset and the chosen time. It is the `selected` utility: a flat 7% ink tint (`bg-selected`) with a faint edge, no ledge, no sink. List rows (Nav, Command) use only the tint, `bg-selected`. A choice you make (checkbox, radio, switch, the picked calendar day) stays primary. Checkbox and Radio are 16px, so they take a 1px ledge (`shadow-ledge-sm`, `shadow-ledge-sm-primary` when checked) and a 1px press. Invalid controls show a red border and a red ring on focus; no halos.

| Variant     | Fill                                      | Edge                                     | Hover                                         |
| ----------- | ----------------------------------------- | ---------------------------------------- | --------------------------------------------- |
| Default     | `bg-primary`, border 12% darker           | `shadow-ledge-primary` (fill 35% darker) | fill 8% darker                                |
| Destructive | `bg-destructive`, border 12% darker       | `shadow-ledge-destructive`               | fill 8% darker                                |
| Secondary   | `bg-foreground/7`, `border-foreground/10` | `shadow-ledge`                           | `bg-foreground/10`                            |
| Outline     | `bg-card`, `border-foreground/15`         | `shadow-ledge`                           | card mixed with 4% foreground                 |
| Ghost       | none                                      | none                                     | becomes outline: border, white fill and ledge |

Hover darkens a fill; it never fades it to transparent. Ghost is secondary without its fill until hovered.

| Size              | Height | Label | Icon                  | Use                                          |
| ----------------- | ------ | ----- | --------------------- | -------------------------------------------- |
| `sm`, `icon-sm`   | 24px   | 12px  | 12px                  | Dense rows, table actions, chips             |
| `default`, `icon` | 28px   | 13px  | 14px                  | Almost everything                            |
| `lg`, `icon-lg`   | 32px   | 14px  | 14px (16px icon-only) | The one main action on a page or empty state |

Fields share the same three heights through their own `size` prop (`sm` 24px, `default` 28px, `lg` 32px): Input, Input group, Select and the date pickers, so a field lines up with the buttons beside it. They keep field type (14px, 12px at `sm`) and share the 7px control corners. Textarea grows with its content and has no size.

Tabs take the same three sizes on `TabsList` (`size="sm" | "default" | "lg"`), so a tab bar lines up with the buttons beside it. Use `sm` in a toolbar of small buttons.

### Type

Outfit Variable, antialiased. Weight carries hierarchy, so use it sparingly.

| Weight | Class                   | Used for                                                                              |
| ------ | ----------------------- | ------------------------------------------------------------------------------------- |
| 400    | `font-normal` (default) | Body copy, table cells, menu items, option labels next to a checkbox, radio or switch |
| 500    | `font-medium`           | Buttons, field labels, tab triggers, badges, table headers, small group headings      |
| 600    | `font-semibold`         | Titles: Card, Dialog, Sheet, Empty, page and section headings in stories              |

Do not use `font-bold`. Do not bold a value just to make it stand out: use `text-foreground` against `text-muted-foreground` instead. Secondary text is `text-muted-foreground`, never a lighter weight.

Sizes come from the scale only: `text-2xs` (10px, badges and keyboard hints), `text-xs`, `text-sm`, `text-base` and up. Small uppercase labels over a group or a table head use `eyebrow`. No arbitrary sizes like `text-[11px]`.

### States and Radix attributes

Radix sets attributes with values, so style them with the value:

- `data-[state=open]:`, `data-[state=closed]:`, `data-[state=checked]:`, `data-[state=active]:`
- `data-[orientation=horizontal]:`, `data-[orientation=vertical]:`
- Tooltips use `data-[state=delayed-open]:` and `data-[state=instant-open]:`
- cmdk uses `data-[selected=true]:`

Presence variants such as `data-open:`, `data-checked:` or `data-selected:` never match Radix markup, or match every item when the attribute is `"false"`. Do not use them.

Enter and exit animations come from `tw-animate-css` (`animate-in`, `fade-in-0`, `zoom-in-95`, `slide-in-from-top-2`). Respect `motion-reduce:`.

A vertical `Separator` stretches to the height of its row. Shorten it with vertical margin (`my-1.5`), never a height: a fixed height turns `self-stretch` into top alignment, and the line sits off centre.

Focus is shown only for keyboard focus, and it lives _inside_ the control so the shape and the ledge never change:

- The border turns blue (`focus-visible:border-ring`) and a 1px blue line runs just inside it (`--focus-in`), combined with the control's own shadow: `focus-visible:shadow-[var(--ledge),var(--focus-in)]` on buttons and toggles, the same `var(--ledge)` combination on fields.
- On a blue fill (primary, destructive, checked Checkbox/Radio/Switch) the inner line is white instead (`--focus-in-fill`).
- Invalid uses the same construction in red (`border-destructive` + `--invalid-in`). No outer rings, gaps or halos anywhere.

### Padding

Every surface pads its content by 16px (`p-4`, or `px-4` + `py-4`): Card, Dialog, Alert dialog, Sheet, Popover, Hover card, Surface. There is one card size; no 24px variant. Close buttons in Dialog and Sheet sit at `top-3 right-3`, centred on the title line.

Navigation rows are always Nav (`NavList`, `NavListItem`, `NavItem`, `NavBadge`, `NavAction`), wherever they sit. Sidebar is only the shell around them: open state, ⌘B, the phone sheet, its header, content and footer, and `SidebarSwitcher` for the menus that open from the header and footer.

## Stories

### Files and titles

One file per component, named after it: `stories/components/<component>.stories.tsx`. The title puts the component in a category:

| Category     | Components                                                                        |
| ------------ | --------------------------------------------------------------------------------- |
| Foundations  | Colors, Typography, Radius, Elevation                                             |
| Actions      | Button, Toggle, Toggle group                                                      |
| Forms        | Input, Textarea, Input group, Select, Checkbox, Radio group, Switch, Field, Label |
| Dates        | Calendar, Date range picker, Date time picker                                     |
| Overlays     | Dialog, Alert dialog, Sheet, Popover, Tooltip, Hover card, Dropdown menu, Command |
| Feedback     | Alert, Toast, Empty, Skeleton                                                     |
| Data display | Card, Table, Chart, Avatar, Badge                                                 |
| Layout       | Tabs, Nav, Sidebar, Pagination, Separator, Scroll area, Collapsible               |

Titles are in sentence case: `Overlays/Alert dialog`, not `Overlays/AlertDialog`.

### Meta

- Set `component` so the Docs page lists the props.
- Write `parameters.docs.description.component`: one or two sentences on what the component is for and when to reach for it instead of its neighbours.
- Give the main props `argTypes` with the real options, and hide props that make no sense as controls (`asChild`, `className`, event handlers).

### Which stories

No `Example` stories: every story documents the component itself. In this order, and only the ones that apply:

1. `Playground`: driven by `args`, so the controls work. Only for components with props worth playing with.
2. `Variants`, `Sizes`, `States`: reference sheets built with `Specimens` and `Specimen` from `../_shared/specimen`. Every row has a short label.

Overlays (Dialog, Sheet, Popover, Menu, Command, Hover card, Tooltip) must show their content without a click. Render them open (`defaultOpen` or `open`) in at least one story, and give those stories `parameters: { docs: { story: { inline: false, height: "420px" } } }` so each renders in its own frame on the Docs page.

### Content

Zilfu is a social media scheduler: posts, channels (Instagram, LinkedIn, X, Threads, TikTok), a content calendar, approvals, teammates and analytics. Write copy that belongs there.

- Sentence case everywhere, including buttons: "Schedule post", not "Schedule Post".
- Real words, never "Hover me", "Open popover", "Item 1" or lorem ipsum.
- Name the action on buttons: "Delete post", not "OK".
- Use `Surface` from `../_shared/specimen` when a story needs a white page panel around it.
- Keep the layout calm: consistent gaps (`gap-3` inside a row, `gap-6` between groups), and widths that fit the content (`w-80`, `w-96`, `max-w-md`).

### Post status

Statuses always use the same badge variant, so a status reads the same in every list:

| Status         | Badge variant |
| -------------- | ------------- |
| Published      | `success`     |
| Scheduled      | `info`        |
| Needs approval | `warning`     |
| Draft          | `secondary`   |
| Failed         | `destructive` |

### Check your work

Run `pnpm typecheck`, then look at every story you touched in both themes. The paintbrush in the toolbar switches theme; in a URL, add `&globals=theme:dark`.
