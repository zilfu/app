import { cn } from "@/shared/lib/utils";
import type { ConnectedAssistant } from "../types";
import { CliSetupCard } from "./cli-setup-card";
import { ConnectAssistantCard } from "./connect-assistant-card";
import { ConnectedAssistantsCard } from "./connected-assistants-card";

export interface AiAgentsContentProps {
  assistants: ConnectedAssistant[];
  mcpUrl: string;
  embedded?: boolean;
}

/**
 * MCP and the CLI: the two ways something other than a browser drives the
 * queue.
 *
 * Both sign in through the browser, so the API key is not on this screen. It
 * lives with the REST API, for scripts and the few clients that need one.
 */
export function AiAgentsContent({ assistants, mcpUrl, embedded = false }: AiAgentsContentProps) {
  return (
    <div
      className={cn("flex flex-col gap-6 pb-12", !embedded && "mx-auto max-w-2xl pt-4 md:pt-12")}
    >
      <ConnectAssistantCard mcpUrl={mcpUrl} />

      <ConnectedAssistantsCard assistants={assistants} />

      <CliSetupCard />

      <p className="text-xs text-muted-foreground">
        Every tool an agent can call is listed at{" "}
        <a
          href="https://zilfu.app/docs/mcp-tools"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-foreground underline underline-offset-4"
        >
          zilfu.app/docs
        </a>
        .
      </p>
    </div>
  );
}
