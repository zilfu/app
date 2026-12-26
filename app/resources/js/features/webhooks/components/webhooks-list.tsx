import { Badge } from "@zilfu/design/badge";
import { Button } from "@zilfu/design/button";
import { RefreshCwIcon, TrashIcon } from "lucide-react";
import { formatDateTime } from "@/shared/lib/dates";
import type { Webhook } from "../types";

interface Props {
  webhooks: Webhook[];
  onToggleActive: (webhook: Webhook) => void;
  onRotate: (webhook: Webhook) => void;
  onDelete: (webhook: Webhook) => void;
}

/**
 * Configured webhook endpoints with enable/disable, rotate, and delete actions.
 *
 * Rows rather than a table: an address and its events need the whole width
 * beside the settings list, and on a phone columns would scroll out of view.
 */
export function WebhooksList({ webhooks, onToggleActive, onRotate, onDelete }: Props) {
  return (
    <ul className="flex flex-col divide-y">
      {webhooks.map((webhook) => {
        return (
          <li
            key={webhook.id}
            className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate font-medium" title={webhook.url}>
                  {webhook.url}
                </span>
                <Badge variant={webhook.is_active ? "default" : "outline"}>
                  {webhook.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1">
                {webhook.events.map((event) => {
                  return (
                    <Badge key={event} variant="secondary">
                      {event}
                    </Badge>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                Added {formatDateTime(webhook.created_at)}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`${webhook.is_active ? "Disable" : "Enable"} ${webhook.url}`}
                onClick={() => {
                  return onToggleActive(webhook);
                }}
              >
                {webhook.is_active ? "Disable" : "Enable"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title="Issue a new signing secret"
                aria-label={`Issue a new signing secret for ${webhook.url}`}
                onClick={() => {
                  return onRotate(webhook);
                }}
              >
                <RefreshCwIcon />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title="Delete"
                aria-label={`Delete ${webhook.url}`}
                onClick={() => {
                  return onDelete(webhook);
                }}
              >
                <TrashIcon />
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
