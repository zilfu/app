import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";

function RadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      className={cn("grid w-full gap-3", className)}
      {...props}
    />
  );
}

function RadioGroupItem({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        "group/radio-group-item peer relative flex aspect-square size-4 shrink-0 rounded-full border border-foreground/25 cursor-pointer bg-card shadow-ledge-sm transition-[background-color,border-color,box-shadow,translate] duration-150 ease-out outline-none active:not-disabled:translate-y-px active:not-disabled:shadow-none after:absolute after:-inset-x-3 after:-inset-y-2 hover:border-foreground/40 data-[state=unchecked]:focus-visible:border-ring data-[state=unchecked]:focus-visible:shadow-[var(--ledge-sm),var(--focus-in)] data-[state=checked]:focus-visible:shadow-[var(--ledge-sm-primary),var(--focus-in-fill)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-foreground/25 aria-invalid:border-destructive aria-invalid:shadow-[var(--ledge-sm),var(--invalid-in)] dark:bg-input/30 dark:aria-invalid:border-destructive/50 data-[state=checked]:border-[color-mix(in_oklch,var(--primary),black_12%)] data-[state=checked]:bg-primary data-[state=checked]:shadow-ledge-sm-primary dark:data-[state=checked]:bg-primary",
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="flex size-full items-center justify-center"
      >
        <span className="size-1.5 shadow-xs rounded-full bg-primary-foreground" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
}

export { RadioGroup, RadioGroupItem };
