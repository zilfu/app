import * as React from "react";
import { cn } from "../lib/utils";

// Heights follow Button (sm 24px, default 28px, lg 32px), so a field lines up with
// the buttons beside it. This replaces the native numeric `size` attribute.
function Input({
  className,
  type,
  size = "default",
  ...props
}: Omit<React.ComponentProps<"input">, "size"> & { size?: "sm" | "default" | "lg" }) {
  return (
    <input
      type={type}
      data-slot="input"
      data-size={size}
      className={cn(
        "h-7 data-[size=sm]:h-6 data-[size=sm]:px-2 data-[size=sm]:md:text-xs data-[size=lg]:h-8 data-[size=lg]:px-3 w-full min-w-0 rounded-[7px] border border-input bg-card px-2.5 py-1 text-base shadow-ledge transition-[color,box-shadow,border-color] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:shadow-[var(--ledge),var(--focus-in)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 read-only:cursor-default read-only:enabled:bg-muted dark:read-only:enabled:bg-muted aria-invalid:border-destructive aria-invalid:focus-visible:border-destructive dark:aria-invalid:focus-visible:border-destructive aria-invalid:focus-visible:shadow-[var(--ledge),var(--invalid-in)] md:text-sm dark:bg-input/30 dark:aria-invalid:border-destructive/50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
