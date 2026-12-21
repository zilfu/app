import { Tabs as TabsPrimitive } from "radix-ui";
import * as React from "react";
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
        "group/tabs-list inline-flex h-7 data-[size=sm]:h-6 data-[size=lg]:h-8 w-fit items-stretch overflow-hidden rounded-[7px] border border-foreground/15 bg-card text-muted-foreground shadow-ledge [&>*+*]:border-l [&>*+*]:border-l-foreground/15",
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
        "inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 text-[0.8125rem] font-medium whitespace-nowrap text-muted-foreground transition-[color,background-color,box-shadow] duration-150 ease-out outline-none first:rounded-l-[6px] last:rounded-r-[6px] hover:not-disabled:bg-[color-mix(in_oklch,var(--card),var(--foreground)_4%)] hover:not-disabled:text-foreground focus-visible:shadow-[var(--focus-in)] disabled:cursor-not-allowed disabled:opacity-50 data-[state=active]:bg-foreground/7 data-[state=active]:text-foreground data-[state=active]:shadow-[inset_0_2px_0_oklch(0.17_0.006_270/8%)] data-[state=active]:hover:not-disabled:bg-foreground/9 data-[state=active]:focus-visible:shadow-[var(--focus-in)] dark:data-[state=active]:shadow-[inset_0_2px_0_rgb(0_0_0/0.3)] dark:data-[state=active]:focus-visible:shadow-[var(--focus-in)] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 group-data-[size=sm]/tabs-list:gap-1 group-data-[size=sm]/tabs-list:px-2.5 group-data-[size=sm]/tabs-list:text-xs group-data-[size=sm]/tabs-list:[&_svg:not([class*='size-'])]:size-3 group-data-[size=lg]/tabs-list:px-3.5 group-data-[size=lg]/tabs-list:text-sm",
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
