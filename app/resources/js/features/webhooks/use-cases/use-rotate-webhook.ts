import { router } from "@inertiajs/react";
import { useConfirmation } from "@/shared/hooks/use-confirmation";
import type { Webhook } from "../types";

/**
 * Replace a webhook's signing secret, after a confirmation.
 *
 * The old one stops working right away, and the new one is only shown once.
 */
export function useRotateWebhook(spaceId: number) {
  const { confirm } = useConfirmation();

  const rotate = async (webhook: Webhook) => {
    if (
      await confirm({
        message: "Issue a new signing secret?",
        description:
          "The current secret stops verifying immediately. Any endpoint checking signatures will reject deliveries until you give it the new one.",
        confirmLabel: "Rotate",
        destructive: true,
      })
    ) {
      router.post(`/spaces/${spaceId}/webhooks/${webhook.id}/rotate`, undefined, {
        preserveScroll: true,
      });
    }
  };

  return { rotate };
}
