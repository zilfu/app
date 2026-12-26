import { cva, type VariantProps } from "class-variance-authority";
import { Toggle as TogglePrimitive } from "radix-ui";
import * as React from "react";
import { press } from "../lib/press";
import { cn } from "../lib/utils";

// Built like Button. A toggle that is on looks like a pressed button.
const toggleVariants = cva(
  [
    "group/toggle inline-flex items-center justify-center gap-1.5 rounded-[7px] border border-transparent font-medium whitespace-nowrap text-muted-foreground transition-[color,background-color,border-color,box-shadow,translate] duration-150 ease-out outline-none cursor-pointer hover:not-disabled:text-foreground focus-visible:border-ring focus-visible:shadow-[var(--focus-in)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:shadow-[var(--invalid-in)] data-[state=on]:selected data-[state=on]:focus-visible:shadow-[var(--focus-in)] [&_svg]:pointer-events-none [&_svg]:shrink-0",
    press,
  ],
  {
    variants: {
      variant: {
        default:
          "hover:not-disabled:border-foreground/15 hover:not-disabled:bg-card hover:not-disabled:shadow-ledge",
        outline:
          "border-foreground/15 bg-card shadow-ledge data-[state=off]:focus-visible:shadow-[var(--ledge),var(--focus-in)] hover:not-disabled:bg-[color-mix(in_oklch,var(--card),var(--foreground)_4%)]",
      },
      size: {
        // The same heights as Button.
        sm: "h-6 min-w-6 px-1.5 text-xs [&_svg:not([class*='size-'])]:size-3",
        default: "h-7 min-w-7 px-2 text-[0.8125rem] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-8 min-w-8 px-2.5 text-sm [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Toggle({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
