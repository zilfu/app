import * as React from "react";
import { cn } from "../lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-[7px] border border-input bg-card px-2.5 py-2 text-base shadow-ledge transition-[color,box-shadow,border-color] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:shadow-[var(--ledge),var(--focus-in)] disabled:cursor-not-allowed disabled:opacity-50 read-only:cursor-default read-only:enabled:bg-muted dark:read-only:enabled:bg-muted aria-invalid:border-destructive aria-invalid:focus-visible:border-destructive dark:aria-invalid:focus-visible:border-destructive aria-invalid:focus-visible:shadow-[var(--ledge),var(--invalid-in)] md:text-sm dark:bg-input/30 dark:aria-invalid:border-destructive/50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
