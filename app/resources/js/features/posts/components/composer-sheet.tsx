import { Alert, AlertDescription, AlertTitle } from "@zilfu/design/alert";
import { Button } from "@zilfu/design/button";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from "@zilfu/design/sheet";
import { AlertTriangleIcon, XIcon } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import type { ComposerIssue } from "../domain/composer-errors";

/** The sheet around the composer: its form and its header. */
export function ComposerSheet({
  open,
  onOpenChange,
  title,
  badge,
  widthClassName,
  onSubmit,
  overlays,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** A badge next to the title, for the review's status. */
  badge?: ReactNode;
  widthClassName: string;
  onSubmit: (event: FormEvent) => void;
  /** Dialogs on top of the sheet. Rendered inside it, so they don't compete for the focus. */
  overlays?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {overlays}
      <SheetContent
        showCloseButton={false}
        className={cn("flex flex-col gap-0 p-0 data-[side=right]:w-full", widthClassName)}
      >
        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <SheetHeader className="flex-row items-center justify-between border-b px-6 py-2.5">
            {badge ? (
              <div className="flex items-center gap-2">
                <SheetTitle>{title}</SheetTitle>
                {badge}
              </div>
            ) : (
              <SheetTitle>{title}</SheetTitle>
            )}
            <SheetClose asChild>
              <Button type="button" variant="ghost" size="icon-sm" className="-mr-2">
                <XIcon />
                <span className="sr-only">Close</span>
              </Button>
            </SheetClose>
          </SheetHeader>
          {children}
        </form>
      </SheetContent>
    </Sheet>
  );
}

/**
 * The errors of the last submit.
 *
 * This is the only place that shows their text, so none is ever out of view. The fields
 * point here with `aria-describedby`.
 */
export function ComposerIssues({ title, issues }: { title: string; issues: ComposerIssue[] }) {
  if (issues.length === 0) {
    return null;
  }

  return (
    <Alert variant="destructive" className="mx-6 mt-4 w-auto">
      <AlertTriangleIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {issues.length === 1 ? (
          <span id={issues[0].id}>{issues[0].message}</span>
        ) : (
          <ul className="list-disc pl-4">
            {issues.map((issue) => {
              return (
                <li key={issue.id} id={issue.id}>
                  {issue.message}
                </li>
              );
            })}
          </ul>
        )}
      </AlertDescription>
    </Alert>
  );
}

/** An empty sheet, so it can animate before its post is known. */
export function ComposerSheetPlaceholder({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-2xl" />
    </Sheet>
  );
}
