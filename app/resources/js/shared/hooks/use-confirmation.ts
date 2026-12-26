import { createContext, useContext } from "react";

export interface ConfirmationRequest {
  /** The question, which becomes the dialog's title. */
  message: string;
  /** More details, if the question needs them. */
  description?: string;
  /** The confirm button's text, such as "Delete". Defaults to "Continue". */
  confirmLabel?: string;
  /** Whether to color the confirm button as dangerous. */
  destructive?: boolean;
}

export type Confirm = (request: ConfirmationRequest) => Promise<boolean>;

export const ConfirmationContext = createContext<Confirm | null>(null);

/**
 * Ask a yes or no question: `if (await confirm({ message }))`.
 *
 * It resolves to false when the dialog is closed. Requires a `ConfirmationProvider`.
 */
export function useConfirmation() {
  const confirm = useContext(ConfirmationContext);

  if (!confirm) {
    throw new Error("useConfirmation must be used within a ConfirmationProvider");
  }

  return { confirm };
}
