import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@zilfu/design/alert-dialog";
import { type ReactNode, useCallback, useRef, useState } from "react";
import { ConfirmationContext, type ConfirmationRequest } from "@/shared/hooks/use-confirmation";

/** The dialog behind every `useConfirmation()`. */
export function ConfirmationProvider({ children }: { children: ReactNode }) {
  // Kept apart from the request, so the text stays while the dialog closes.
  const [request, setRequest] = useState<ConfirmationRequest | null>(null);
  const [open, setOpen] = useState(false);
  const answer = useRef<((confirmed: boolean) => void) | null>(null);

  // Safe to call twice, because closing the dialog after an answer calls it again.
  const settle = (confirmed: boolean) => {
    answer.current?.(confirmed);
    answer.current = null;
    setOpen(false);
  };

  const confirm = useCallback((next: ConfirmationRequest) => {
    return new Promise<boolean>((resolve) => {
      // Decline the previous question, or its caller would wait forever.
      answer.current?.(false);
      answer.current = resolve;
      setRequest(next);
      setOpen(true);
    });
  }, []);

  return (
    <ConfirmationContext value={confirm}>
      {children}
      <AlertDialog
        open={open}
        onOpenChange={(nowOpen) => {
          return !nowOpen && settle(false);
        }}
      >
        <AlertDialogContent
          // Radix sets this attribute even when there is no description.
          {...(request?.description ? {} : { "aria-describedby": undefined })}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{request?.message}</AlertDialogTitle>
            {request?.description && (
              <AlertDialogDescription>{request.description}</AlertDialogDescription>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={request?.destructive ? "destructive" : "default"}
              onClick={() => {
                return settle(true);
              }}
            >
              {request?.confirmLabel ?? "Continue"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmationContext>
  );
}
