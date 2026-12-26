import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "lucide-react";
import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";
import { Button } from "./button";

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      aria-label="pagination"
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  );
}

function PaginationContent({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  );
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

type PaginationLinkProps = React.ComponentProps<typeof Button> & { isActive?: boolean };

/** A page number. Use `asChild` for a link. */
function PaginationLink({ isActive, size = "icon", className, ...props }: PaginationLinkProps) {
  return (
    <Button
      // The icon sizes set no font size.
      className={cn("text-[0.8125rem] tabular-nums data-[active=true]:selected", className)}
      type={props.asChild ? undefined : "button"}
      variant="ghost"
      size={size}
      aria-current={isActive ? "page" : undefined}
      data-slot="pagination-link"
      data-active={isActive}
      {...props}
    />
  );
}

type PaginationDirectionProps = Omit<PaginationLinkProps, "size"> & { text?: string };

/*
 * With `asChild`, the icon and the label are placed inside the link.
 */
function PaginationPrevious({ text = "Previous", children, ...props }: PaginationDirectionProps) {
  return (
    <PaginationLink aria-label="Go to previous page" size="default" {...props}>
      <ChevronLeftIcon data-icon="inline-start" />
      <span className="sm:block hidden">{text}</span>
      <Slot.Slottable>{children}</Slot.Slottable>
    </PaginationLink>
  );
}

function PaginationNext({ text = "Next", children, ...props }: PaginationDirectionProps) {
  return (
    <PaginationLink aria-label="Go to next page" size="default" {...props}>
      <span className="sm:block hidden">{text}</span>
      <ChevronRightIcon data-icon="inline-end" />
      <Slot.Slottable>{children}</Slot.Slottable>
    </PaginationLink>
  );
}

function PaginationEllipsis({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn(
        "flex size-7 items-center justify-center text-muted-foreground [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    >
      <MoreHorizontalIcon />
      <span className="sr-only">More pages</span>
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
};
