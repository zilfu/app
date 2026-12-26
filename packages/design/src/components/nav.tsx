import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";

function NavList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="nav-list" className={cn("flex flex-col gap-0.5", className)} {...props} />;
}

/** An item of a NavList. It positions a NavAction. */
function NavListItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="nav-list-item" className={cn("relative", className)} {...props} />;
}

/** The label above a group of items. */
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
 * A row of a navigation.
 *
 * Use `asChild` for a link. `active` also sets `aria-current="page"`.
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
 * A count at the end of a NavItem.
 *
 * Screen readers skip it, so add the count to the item's `aria-label`.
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
 * A second link on a row. Place it next to the NavItem, in a NavListItem, because links
 * can't be nested.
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
