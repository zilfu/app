import { usePage } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@zilfu/design/card";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import type { Space } from "@/shared/types";
import type { Webhook } from "../types";
import { useDeleteWebhook } from "../use-cases/use-delete-webhook";
import { useRotateWebhook } from "../use-cases/use-rotate-webhook";
import { useToggleWebhook } from "../use-cases/use-toggle-webhook";
import { CreateWebhookDialog } from "./create-webhook-dialog";
import { WebhookSecretAlert } from "./webhook-secret-alert";
import { WebhooksEmpty } from "./webhooks-empty";
import { WebhooksList } from "./webhooks-list";

export interface WebhooksContentProps {
  space: Pick<Space, "id" | "name">;
  webhooks: { data: Webhook[] };
}

export function WebhooksContent({ space, webhooks }: WebhooksContentProps) {
  const { flash } = usePage().props;
  const [open, setOpen] = useState(false);
  const { toggle: onToggleActive } = useToggleWebhook(space.id);
  const { rotate: onRotate } = useRotateWebhook(space.id);
  const { remove: onDelete } = useDeleteWebhook(space.id);

  return (
    <div className="flex w-full flex-col gap-6">
      {flash.new_webhook_secret && <WebhookSecretAlert secret={flash.new_webhook_secret} />}

      <Card>
        <CardHeader>
          <CardTitle>Endpoints</CardTitle>
          <CardDescription>
            Each address gets a signed request when one of its events happens.
          </CardDescription>
          <CardAction>
            <Button
              size="sm"
              onClick={() => {
                return setOpen(true);
              }}
            >
              <PlusIcon />
              Add Webhook
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {webhooks.data.length === 0 ? (
            <WebhooksEmpty />
          ) : (
            <WebhooksList
              webhooks={webhooks.data}
              onToggleActive={onToggleActive}
              onRotate={onRotate}
              onDelete={onDelete}
            />
          )}
        </CardContent>
      </Card>

      <CreateWebhookDialog spaceId={space.id} open={open} onOpenChange={setOpen} />
    </div>
  );
}
