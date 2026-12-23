import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";

/** A vertical list of nav items, such as a sidebar section or a settings rail. */
function NavList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="nav-list" className={cn("flex flex-col gap-0.5", className)} {...props} />;
}

/** One entry in a NavList. Positions a NavAction against its row. */
function NavListItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="nav-list-item" className={cn("relative", className)} {...props} />;
}

/** The eyebrow over a group of nav items. */
function NavLabel({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="nav-label"
      className={cn("eyebrow px-2 pb-1 text-muted-foreground", className)}
      {...props}
    />
  );
}

/**
 * One row of navigation, the same row as the app sidebar: 32px, 14px label, 16px icon.
 * At rest it is quiet (60% ink); hover tints it; the current page is tinted and medium.
 * Render a link through `asChild`; `active` also sets `aria-current="page"`.
 */
function NavItem({
  className,
  asChild = false,
  active = false,
  ...props
}: React.ComponentProps<"a"> & { asChild?: boolean; active?: boolean }) {
  const Comp = asChild ? Slot.Root : "a";

  return (
    <Comp
      data-slot="nav-item"
      data-active={active}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-8 w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm whitespace-nowrap text-foreground/60 transition-colors duration-150 outline-none hover:bg-muted hover:text-accent-foreground focus-visible:shadow-[var(--focus-in)] data-[active=true]:bg-selected data-[active=true]:font-medium data-[active=true]:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

/**
 * A count at the end of a row, such as unread messages. Put it inside the NavItem;
 * it takes the row's ink, so it is quiet at rest and full on the current page.
 * It is aria-hidden: say the count in the item's `aria-label` instead.
 */
function NavBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="nav-badge"
      className={cn("ml-auto pr-1 text-xs tabular-nums", className)}
      {...props}
    />
  );
}

/**
 * A second target on a row, such as a shortcut to what needs attention. It sits
 * beside the NavItem (a link can't hold another link), so place it in a NavListItem.
 */
function NavAction({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="nav-action"
      className={cn(
        "absolute top-1/2 right-0.5 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:shadow-[var(--focus-in)] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

export { NavAction, NavBadge, NavItem, NavLabel, NavList, NavListItem };
