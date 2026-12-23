import { HoverCard as HoverCardPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";

function HoverCard({ ...props }: React.ComponentProps<typeof HoverCardPrimitive.Root>) {
  return <HoverCardPrimitive.Root data-slot="hover-card" {...props} />;
}

function HoverCardTrigger({ ...props }: React.ComponentProps<typeof HoverCardPrimitive.Trigger>) {
  return <HoverCardPrimitive.Trigger data-slot="hover-card-trigger" {...props} />;
}

function HoverCardContent({
  className,
  align = "center",
  sideOffset = 4,
  collisionPadding = 12,
  children,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Content>) {
  return (
    <HoverCardPrimitive.Portal>
      <HoverCardPrimitive.Content
        data-slot="hover-card-content"
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          "z-50 flex w-72 origin-(--radix-hover-card-content-transform-origin) flex-col rounded-lg bg-popover text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-hidden duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 motion-reduce:animate-none",
          className,
        )}
        {...props}
      >
        {/* The card is as tall as its content and never scrolls — a scrollbar in
            something that appears on hover and vanishes on leave is unusable, since
            reaching for it is the same gesture as dismissing the card. Whatever goes
            in here has to bound its own height instead. */}
        <div className="gap-4 p-4 flex flex-col rounded-[inherit]">{children}</div>
        {/* Same arrow as PopoverArrow: a square carrying the panel's hairline on
            its outer edges, half tucked over the panel so there is no seam. */}
        <HoverCardPrimitive.Arrow asChild>
          <span className="size-3 block -translate-y-1/2 rotate-45 rounded-br-[3px] border-r border-b border-foreground/15 bg-popover shadow-[2px_2px_3px_-1px_rgb(0_0_0/0.08)]" />
        </HoverCardPrimitive.Arrow>
      </HoverCardPrimitive.Content>
    </HoverCardPrimitive.Portal>
  );
}

export { HoverCard, HoverCardContent, HoverCardTrigger };
