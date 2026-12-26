import type { ConnectedAssistant } from "../types";
import { AssistantPromptsCard } from "./assistant-prompts-card";
import { AssistantsList } from "./assistants-list";
import { DocsLink } from "./docs-link";

export interface AiAgentsContentProps {
  assistants: ConnectedAssistant[];
  mcpUrl: string;
}

/**
 * The MCP server and the CLI.
 *
 * Both sign in through the browser, so the API key isn't shown here.
 */
export function AiAgentsContent({ assistants, mcpUrl }: AiAgentsContentProps) {
  return (
    <>
      <div className="flex flex-col gap-3">
        <AssistantsList assistants={assistants} mcpUrl={mcpUrl} />
        <p className="px-1 text-xs text-pretty text-muted-foreground">
          You approve each one once, in the browser, with no key to copy. Using something else, or a
          client that asks for a key? <DocsLink path="mcp-connecting">See the setup guide</DocsLink>
          .
        </p>
      </div>

      <AssistantPromptsCard />
    </>
  );
}
