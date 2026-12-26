import { Button } from "@zilfu/design/button";
import { BookOpenIcon } from "lucide-react";
import type { ConnectedAssistant } from "../types";
import { AssistantPromptsCard } from "./assistant-prompts-card";
import { ConnectAssistantCard } from "./connect-assistant-card";
import { ConnectedAssistantsCard } from "./connected-assistants-card";

export interface AiAgentsContentProps {
  assistants: ConnectedAssistant[];
  mcpUrl: string;
}

/**
 * MCP and the CLI: the two ways something other than a browser drives the
 * queue.
 *
 * The order follows what the person came for. With nothing connected that is
 * setting one up, so the picker leads; after that it is what they connected and
 * what to ask it, and adding another one waits below.
 *
 * Both sign in through the browser, so the API key is not on this screen. It
 * lives with the REST API, for scripts and the few clients that need one.
 */
export function AiAgentsContent({ assistants, mcpUrl }: AiAgentsContentProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pt-3 pb-12 md:pt-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex max-w-xl min-w-0 flex-col gap-0.5">
          <h1 className="text-lg font-medium">AI agents</h1>
          <p className="text-sm text-pretty text-muted-foreground">
            Plan, schedule and check your posts from the assistant you already use.
          </p>
        </div>
        <Button variant="outline" asChild>
          <a href="https://zilfu.app/docs/mcp-connecting" target="_blank" rel="noreferrer">
            <BookOpenIcon data-icon="inline-start" />
            Setup guide
          </a>
        </Button>
      </header>

      {assistants.length === 0 ? (
        <>
          <ConnectAssistantCard title="Where do you work?" mcpUrl={mcpUrl} />
          <AssistantPromptsCard />
        </>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2">
            <ConnectedAssistantsCard assistants={assistants} />
            <AssistantPromptsCard />
          </div>
          <ConnectAssistantCard title="Add another" mcpUrl={mcpUrl} />
        </>
      )}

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
