import { Tabs as TabsPrimitive } from "radix-ui";
import * as React from "react";
import { press } from "../lib/press";
import { cn } from "../lib/utils";

function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

// Heights follow Button (sm 24px, default 28px, lg 32px), so a tab bar lines up with the buttons beside it.
function TabsList({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & { size?: "sm" | "default" | "lg" }) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-size={size}
      className={cn(
        // Like a joined outline ToggleGroup: the bar owns only the ledge, and each tab
        // carries its own border, so a pressed tab takes its edges down with it.
        "group/tabs-list inline-flex h-7 data-[size=sm]:h-6 data-[size=lg]:h-8 w-fit items-stretch rounded-[7px] text-muted-foreground shadow-ledge",
        className,
      )}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 border border-foreground/15 bg-card px-3 not-first:border-l-0 focus-visible:z-10 text-[0.8125rem] font-medium whitespace-nowrap text-muted-foreground transition-[color,background-color,border-color,box-shadow,translate] duration-150 ease-out outline-none first:rounded-l-[7px] last:rounded-r-[7px] hover:not-disabled:bg-[color-mix(in_oklch,var(--card),var(--foreground)_4%)] hover:not-disabled:text-foreground focus-visible:shadow-[var(--focus-in)] disabled:cursor-not-allowed disabled:opacity-50 data-[state=active]:selected data-[state=active]:focus-visible:shadow-[var(--focus-in)] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 group-data-[size=sm]/tabs-list:gap-1 group-data-[size=sm]/tabs-list:px-2.5 group-data-[size=sm]/tabs-list:text-xs group-data-[size=sm]/tabs-list:[&_svg:not([class*='size-'])]:size-3 group-data-[size=lg]/tabs-list:px-3.5 group-data-[size=lg]/tabs-list:text-sm",
        press,
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
