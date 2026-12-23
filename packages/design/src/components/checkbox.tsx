import { CheckIcon, MinusIcon } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";

function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer relative flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-foreground/25 cursor-pointer bg-card text-primary-foreground shadow-ledge-sm transition-[background-color,border-color,box-shadow,translate] duration-150 ease-out outline-none active:not-disabled:translate-y-px active:not-disabled:shadow-none group-has-disabled/field:opacity-50 after:absolute after:-inset-x-3 after:-inset-y-2 hover:border-foreground/40 data-[state=unchecked]:focus-visible:border-ring data-[state=unchecked]:focus-visible:shadow-[var(--ledge-sm),var(--focus-in)] data-[state=checked]:focus-visible:shadow-[var(--ledge-sm-primary),var(--focus-in-fill)] data-[state=indeterminate]:focus-visible:shadow-[var(--ledge-sm-primary),var(--focus-in-fill)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-foreground/25 aria-invalid:border-destructive aria-invalid:shadow-[var(--ledge-sm),var(--invalid-in)] dark:bg-input/30 dark:aria-invalid:border-destructive/50 data-[state=checked]:border-[color-mix(in_oklch,var(--primary),black_12%)] data-[state=checked]:bg-primary data-[state=checked]:shadow-ledge-sm-primary data-[state=indeterminate]:border-[color-mix(in_oklch,var(--primary),black_12%)] data-[state=indeterminate]:bg-primary data-[state=indeterminate]:shadow-ledge-sm-primary dark:data-[state=checked]:bg-primary dark:data-[state=indeterminate]:bg-primary",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="[&>svg]:size-3 grid place-content-center text-current [&>svg]:stroke-[3]"
      >
        {props.checked === "indeterminate" ? <MinusIcon /> : <CheckIcon />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
