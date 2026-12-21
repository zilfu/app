import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";

/** A vertical list of nav items, such as a sidebar section or a settings rail. */
function NavList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="nav-list" className={cn("flex flex-col gap-0.5", className)} {...props} />;
}

/** The eyebrow over a group of nav items. */
function NavLabel({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="nav-label"
      className={cn(
        "px-2 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase",
        className,
      )}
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
        "flex h-8 w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm whitespace-nowrap text-foreground/60 transition-colors duration-150 outline-none hover:bg-muted hover:text-accent-foreground focus-visible:shadow-[var(--focus-in)] data-[active=true]:bg-muted data-[active=true]:font-medium data-[active=true]:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

export { NavItem, NavLabel, NavList };
