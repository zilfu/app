import { Switch as SwitchPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";

function Switch({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: "sm" | "default";
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex shrink-0 items-center cursor-pointer rounded-full border p-px transition-colors duration-200 outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-[state=unchecked]:focus-visible:border-ring data-[state=unchecked]:focus-visible:shadow-[var(--focus-in)] data-[state=checked]:focus-visible:shadow-[var(--focus-in-fill)] data-[state=unchecked]:aria-invalid:border-destructive aria-invalid:focus-visible:shadow-[var(--invalid-in)] data-[size=default]:h-5 data-[size=default]:w-9 data-[size=sm]:h-4 data-[size=sm]:w-7 data-[state=checked]:border-[color-mix(in_oklch,var(--primary),black_12%)] data-[state=checked]:bg-primary data-[state=unchecked]:border-foreground/15 data-[state=unchecked]:bg-foreground/7 hover:data-[state=unchecked]:bg-foreground/10 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="ease-out group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 data-[state=unchecked]:translate-x-0 group-data-[size=default]/switch:data-[state=checked]:translate-x-4 group-data-[size=sm]/switch:data-[state=checked]:translate-x-3 pointer-events-none block rounded-full border border-foreground/15 bg-card shadow-ledge-sm ring-0 transition-transform duration-200 group-data-[state=checked]/switch:border-[color-mix(in_oklch,var(--primary),black_25%)] group-data-[state=checked]/switch:shadow-ledge-sm-primary motion-reduce:transition-none dark:bg-foreground dark:group-data-[state=checked]/switch:bg-primary-foreground"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
