import { router } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import { AssistantLogo } from "@/components/assistant-logo";
import { useConfirmation } from "@/shared/hooks/use-confirmation";
import { formatDateTime } from "@/shared/lib/dates";
import type { ConnectedAssistant } from "../types";

/**
 * Where the approval screen sends people who change their mind. Removing Zilfu
 * inside an assistant does not always end its access here; this does.
 */
export function ConnectedAssistantsCard({ assistants }: { assistants: ConnectedAssistant[] }) {
  const { confirm } = useConfirmation();

  const onDisconnect = async (assistant: ConnectedAssistant) => {
    if (
      await confirm({
        message: `Disconnect ${assistant.name}?`,
        description:
          "It loses access to your account right away. Posts it already scheduled stay in your calendar.",
        confirmLabel: "Disconnect",
        destructive: true,
      })
    ) {
      router.delete(`/connected-assistants/${assistant.id}`, { preserveScroll: true });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Connected</CardTitle>
        <CardDescription>
          Everything you approved in the browser. Clients that use your API key aren't listed.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {assistants.map((assistant) => {
            return (
              <li key={assistant.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[7px] border bg-card">
                  <AssistantLogo name={assistant.name} className="size-4.5" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium">{assistant.name}</span>
                  <span className="text-xs text-muted-foreground">
                    Last used {formatDateTime(assistant.last_used_at)}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={`Disconnect ${assistant.name}`}
                  onClick={() => {
                    return onDisconnect(assistant);
                  }}
                >
                  Disconnect
                </Button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
