import type * as React from "react";
import { cn } from "../../src/lib/utils";

/** A list of variants, each with a label. */
export function Specimens({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-5", className)} {...props} />;
}

export function Specimen({
  label,
  align = "center",
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  label: string;
  /** Use "start" for tall rows, to align the label with the top. */
  align?: "center" | "start";
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-[7.5rem_1fr] gap-6",
        align === "center" ? "items-center" : "items-start",
      )}
      {...props}
    >
      <span className={cn("text-xs text-muted-foreground", align === "start" && "pt-0.5")}>
        {label}
      </span>
      <div className={cn("flex flex-wrap items-center gap-3", className)}>{children}</div>
    </div>
  );
}

export function Surface({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-xl bg-card p-4 text-card-foreground shadow-xs ring-1 ring-foreground/10",
        className,
      )}
      {...props}
    />
  );
}
