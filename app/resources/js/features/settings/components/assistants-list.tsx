import { router } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@zilfu/design/collapsible";
import { ChevronDownIcon, TerminalIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { AssistantLogo } from "@/components/assistant-logo";
import { useConfirmation } from "@/shared/hooks/use-confirmation";
import { formatDateTime, relativeTime } from "@/shared/lib/dates";
import { clientForAssistant, MCP_CLIENTS } from "../domain/mcp-clients";
import type { McpClient } from "../domain/mcp-clients";
import type { ConnectedAssistant } from "../types";
import { CopyBlock } from "./copy-block";
import { DocsLink } from "./docs-link";

/**
 * Every assistant once, whether it is connected or not: the connected ones
 * first, each opening in place on what there is to do about it.
 *
 * It deliberately shows no key. An assistant is given the address, sends the
 * person to Zilfu's own approval screen, and gets access they can end here
 * without touching anything else they connected.
 */
export function AssistantsList({
  assistants,
  mcpUrl,
}: {
  assistants: ConnectedAssistant[];
  mcpUrl: string;
}) {
  // Nothing connected means setting one up is why they came, so show how.
  const [open, setOpen] = useState<string | null>(
    assistants.length === 0 ? MCP_CLIENTS[0].id : null,
  );

  const clients = MCP_CLIENTS.map((client) => {
    return {
      client,
      connections: assistants.filter((assistant) => {
        return clientForAssistant(assistant.name) === client;
      }),
    };
  });

  const connected = clients.filter(({ connections }) => {
    return connections.length > 0;
  });

  const available = clients.filter(({ connections }) => {
    return connections.length === 0;
  });

  /** Something we have no steps for, added by hand from the guide. */
  const others = assistants.filter((assistant) => {
    return !clientForAssistant(assistant.name);
  });

  const rowProps = (id: string) => {
    return {
      open: open === id,
      onOpenChange: (next: boolean) => {
        return setOpen(next ? id : null);
      },
    };
  };

  const clientRow = ({ client, connections }: (typeof clients)[number]) => {
    return (
      <AssistantRow
        key={client.id}
        {...rowProps(client.id)}
        label={client.label}
        place={client.place}
        logo={<AssistantLogo name={client.label} className="size-6" />}
        lastUsedAt={connections[0]?.last_used_at}
      >
        {connections.length > 0 && (
          <>
            <Connections assistants={connections} />
            <p className="border-t pt-4 text-sm font-medium">Connect it somewhere else</p>
          </>
        )}
        <McpClientSetup client={client} mcpUrl={mcpUrl} />
      </AssistantRow>
    );
  };

  return (
    <ul
      aria-label="Assistants"
      className="flex flex-col divide-y overflow-hidden rounded-xl border bg-card"
    >
      {connected.map(clientRow)}
      {others.map((assistant) => {
        return (
          <AssistantRow
            key={assistant.id}
            {...rowProps(assistant.id)}
            label={assistant.name}
            logo={<AssistantLogo name={assistant.name} className="size-6" />}
            lastUsedAt={assistant.last_used_at}
          >
            <Connections assistants={[assistant]} />
          </AssistantRow>
        );
      })}
      {available.map(clientRow)}
      {/* Not an MCP client: it is for scripts, and for agents that run commands. */}
      <AssistantRow
        {...rowProps("zilfu-cli")}
        label="Zilfu CLI"
        place="Scripts and other agents"
        logo={<TerminalIcon className="size-6 text-foreground" />}
      >
        <CopyBlock label="CLI" value="npx @zilfu/cli login --web" />
        <Steps steps={["Run this in your terminal.", "Approve on the Zilfu screen that opens."]} />
        <p className="text-xs text-muted-foreground">
          It lists spaces, accounts, posts and analytics, and creates posts, media and slots. On a
          server without a browser?{" "}
          <DocsLink path="cli-getting-started">Sign in with your API key</DocsLink>.
        </p>
      </AssistantRow>
    </ul>
  );
}

function AssistantRow({
  label,
  place,
  logo,
  lastUsedAt,
  open,
  onOpenChange,
  children,
}: {
  label: string;
  place?: string;
  logo: ReactNode;
  /** Set on a connected one. */
  lastUsedAt?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <li>
      <Collapsible open={open} onOpenChange={onOpenChange}>
        <CollapsibleTrigger className="group/row flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors outline-none hover:bg-muted/50 focus-visible:shadow-[var(--focus-in)] sm:px-5">
          {logo}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{label}</span>
            {place && <span className="truncate text-xs text-muted-foreground">{place}</span>}
          </span>
          {lastUsedAt ? (
            <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
              <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
              <span className="sr-only">Connected, </span>
              Used {relativeTime(lastUsedAt)}
            </span>
          ) : (
            <span className="shrink-0 text-sm font-medium text-primary group-data-[state=open]/row:hidden">
              Connect
            </span>
          )}
          <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/row:rotate-180 motion-reduce:transition-none" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="flex flex-col gap-4 px-4 pt-1 pb-5 sm:pr-5 sm:pl-14.5">{children}</div>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

/**
 * One line per connection: the same assistant on two computers is two of them.
 *
 * Where the approval screen sends people who change their mind. Removing Zilfu
 * inside an assistant does not always end its access here; this does.
 */
function Connections({ assistants }: { assistants: ConnectedAssistant[] }) {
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
    <ul className="flex flex-col gap-3">
      {assistants.map((assistant) => {
        return (
          <li key={assistant.id} className="flex items-center justify-between gap-3">
            <span className="min-w-0 text-sm text-muted-foreground">
              Last used {formatDateTime(assistant.last_used_at)}
            </span>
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
  );
}

function McpClientSetup({ client, mcpUrl }: { client: McpClient; mcpUrl: string }) {
  return (
    <>
      {client.snippet ? (
        <CopyBlock label={`${client.label} setup`} value={client.snippet(mcpUrl)} />
      ) : (
        <CopyBlock label="address" value={mcpUrl} />
      )}
      <Steps steps={client.steps} />
    </>
  );
}

function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="flex flex-col gap-3 text-sm">
      {steps.map((step, index) => {
        return (
          <li key={step} className="flex gap-2.5">
            <span
              aria-hidden
              className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums"
            >
              {index + 1}
            </span>
            <span className="min-w-0 pt-px text-pretty">{step}</span>
          </li>
        );
      })}
    </ol>
  );
}
