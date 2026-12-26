import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import { useState } from "react";
import { MCP_CLIENTS } from "../domain/mcp-clients";
import { CopyBlock } from "./copy-block";

/**
 * The in-app door to MCP. Zilfu drives the scheduling; the agent does the
 * writing — keep the copy on that side of the line, there is no native writer.
 *
 * It deliberately shows no key. An assistant is given the address, sends the
 * person to Zilfu's own approval screen, and gets access they can end in the
 * list below without touching anything else they connected.
 */
export function ConnectAssistantCard({ mcpUrl }: { mcpUrl: string }) {
  const [clientId, setClientId] = useState(MCP_CLIENTS[0].id);

  const client =
    MCP_CLIENTS.find((candidate) => {
      return candidate.id === clientId;
    }) ?? MCP_CLIENTS[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Connect an assistant</CardTitle>
        <CardDescription>
          Let Claude, ChatGPT or a coding agent list your accounts, draft and schedule posts, and
          read your analytics. You approve it once in the browser, so there is no key to copy.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Address</span>
          <CopyBlock label="address" value={mcpUrl} />
        </div>

        <Tabs
          value={client.id}
          onValueChange={(next) => {
            return setClientId(next as typeof clientId);
          }}
          className="min-w-0"
        >
          <TabsList aria-label="Assistant" className="max-w-full overflow-x-auto">
            {MCP_CLIENTS.map((candidate) => {
              return (
                <TabsTrigger key={candidate.id} value={candidate.id} className="flex-none">
                  {candidate.label}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>

        {client.snippet && (
          <CopyBlock label={`${client.label} setup`} value={client.snippet(mcpUrl)} />
        )}

        <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-xs text-muted-foreground">
          {client.steps.map((step) => {
            return <li key={step}>{step}</li>;
          })}
        </ol>

        <p className="text-xs text-muted-foreground">
          Using something else, or a client that asks for a key?{" "}
          <a
            href="https://zilfu.app/docs/mcp-connecting"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground underline underline-offset-4"
          >
            See the setup guide
          </a>
          .
        </p>
      </CardContent>
    </Card>
  );
}
