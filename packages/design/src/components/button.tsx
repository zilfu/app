import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[7px] border border-transparent font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,translate] duration-150 ease-out outline-none select-none cursor-pointer active:not-disabled:translate-y-[2px] active:not-disabled:shadow-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:shadow-[var(--ledge),var(--invalid-in)] [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Every button stands on a 2px ledge in a darker shade of itself and sinks onto it
        // when pressed (base: active translate + no shadow). Hover darkens the fill.
        default:
          "border-[color-mix(in_oklch,var(--primary),black_12%)] bg-primary text-primary-foreground shadow-ledge-primary hover:not-disabled:bg-[color-mix(in_oklch,var(--primary),black_8%)] focus-visible:shadow-[var(--ledge-primary),var(--focus-in-fill)]",
        secondary:
          "border-foreground/10 bg-foreground/7 text-foreground shadow-ledge hover:not-disabled:bg-foreground/10 aria-expanded:bg-foreground/10 focus-visible:border-ring focus-visible:shadow-[var(--ledge),var(--focus-in)]",
        // White, a real 1px border, and the neutral ledge.
        outline:
          "border-foreground/15 bg-card text-foreground shadow-ledge hover:not-disabled:bg-[color-mix(in_oklch,var(--card),var(--foreground)_4%)] aria-expanded:bg-[color-mix(in_oklch,var(--card),var(--foreground)_4%)] focus-visible:border-ring focus-visible:shadow-[var(--ledge),var(--focus-in)]",
        // Flat at rest; on hover (or while its menu is open) it becomes the outline button.
        ghost:
          "text-foreground hover:not-disabled:border-foreground/15 hover:not-disabled:bg-card hover:not-disabled:shadow-ledge aria-expanded:border-foreground/15 aria-expanded:bg-card aria-expanded:shadow-ledge focus-visible:border-ring focus-visible:shadow-[var(--focus-in)]",
        destructive:
          "border-[color-mix(in_oklch,var(--destructive),black_12%)] bg-destructive text-white shadow-ledge-destructive hover:not-disabled:bg-[color-mix(in_oklch,var(--destructive),black_8%)] focus-visible:shadow-[var(--ledge-destructive),var(--focus-in-fill)]",
      },
      // An icon beside the label takes 2px less padding on its side, so the icon and
      // the text look evenly inset (icons carry their own whitespace).
      // Three sizes. Default (28px) fits most places; sm for dense rows and chips,
      // lg for the one main action on a page or in an empty state.
      size: {
        sm: "h-6 gap-1 px-2.5 has-data-[icon=inline-start]:pl-2 has-data-[icon=inline-end]:pr-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        default:
          "h-7 gap-1.5 px-3 has-data-[icon=inline-start]:pl-2.5 has-data-[icon=inline-end]:pr-2.5 text-[0.8125rem] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-8 gap-1.5 px-3.5 has-data-[icon=inline-start]:pl-3 has-data-[icon=inline-end]:pr-3 text-sm [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-6 [&_svg:not([class*='size-'])]:size-3",
        icon: "size-7 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-lg": "size-8 [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
