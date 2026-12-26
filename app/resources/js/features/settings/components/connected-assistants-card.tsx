import { router } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import { Separator } from "@zilfu/design/separator";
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
        <CardTitle>Connected assistants</CardTitle>
        <CardDescription>
          Everything you approved in the browser. Clients that use your API key aren't listed.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {assistants.length === 0 && (
          <p className="text-sm text-muted-foreground">Nothing is connected yet.</p>
        )}
        {assistants.map((assistant, index) => {
          return (
            <div key={assistant.id}>
              {index > 0 && <Separator className="my-3" />}
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-0.5">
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
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
