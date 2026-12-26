import type { ConnectedAssistant } from "../types";
import { AssistantPromptsCard } from "./assistant-prompts-card";
import { AssistantsList } from "./assistants-list";
import { DocsLink } from "./docs-link";

export interface AiAgentsContentProps {
  assistants: ConnectedAssistant[];
  mcpUrl: string;
}

/**
 * MCP and the CLI: the two ways something other than a browser drives the
 * queue. Zilfu drives the scheduling; the agent does the writing — keep the
 * copy on that side of the line, there is no native writer.
 *
 * Both sign in through the browser, so the API key is not on this screen. It
 * lives with the REST API, for scripts and the few clients that need one.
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
