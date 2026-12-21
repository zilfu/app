import { AlertDialog as AlertDialogPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "../lib/utils";
import { Button } from "./button";

function AlertDialog({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

function AlertDialogTrigger({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />;
}

function AlertDialogPortal({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />;
}

function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/10 duration-200 supports-backdrop-filter:backdrop-blur-xs data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Same card as `DialogContent`, minus the dismiss affordance: an alert dialog
 * asks a question, and the only ways out are the two answers in its footer.
 */
function AlertDialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content>) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      {/* Radix only waits for an exit animation on this element, so it fades
          too: without it the card below would vanish before animating out. */}
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        className="group/alert-dialog inset-0 p-4 fixed z-50 flex items-start justify-center overflow-y-auto duration-200 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none"
        {...props}
      >
        <div
          className={cn(
            // Narrower and tighter than `DialogContent`: this holds a question
            // and two answers, never a form, so the roomier card just made the
            // words look lost in it.
            "relative my-auto grid w-full max-w-[calc(100%-2rem)] gap-4 rounded-xl bg-popover text-popover-foreground shadow-xl p-4 text-sm ring-1 ring-foreground/10 duration-200 ease-out sm:max-w-sm group-data-[state=open]/alert-dialog:animate-in group-data-[state=open]/alert-dialog:fade-in-0 group-data-[state=open]/alert-dialog:zoom-in-95 group-data-[state=closed]/alert-dialog:animate-out group-data-[state=closed]/alert-dialog:fade-out-0 group-data-[state=closed]/alert-dialog:zoom-out-95 motion-reduce:animate-none motion-reduce:transition-none",
            className,
          )}
        >
          {children}
        </div>
      </AlertDialogPrimitive.Content>
    </AlertDialogPortal>
  );
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col gap-0.5", className)}
      {...props}
    />
  );
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn("text-base leading-snug font-semibold tracking-tight", className)}
      {...props}
    />
  );
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

/** The answer that does the thing. `variant` so a destructive one can look it. */
function AlertDialogAction({
  variant = "default",
  size = "sm",
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <AlertDialogPrimitive.Action asChild>
      <Button data-slot="alert-dialog-action" variant={variant} size={size} {...props} />
    </AlertDialogPrimitive.Action>
  );
}

function AlertDialogCancel({ size = "sm", ...props }: React.ComponentProps<typeof Button>) {
  return (
    <AlertDialogPrimitive.Cancel asChild>
      <Button data-slot="alert-dialog-cancel" variant="outline" size={size} {...props} />
    </AlertDialogPrimitive.Cancel>
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
};
