import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import { useState } from "react";
import { MCP_CLIENTS } from "../domain/mcp-clients";
import type { ApiKeyState } from "../use-cases/use-api-key";
import { CopyBlock } from "./copy-block";

/**
 * The in-app door to MCP. Zilfu drives the scheduling; the agent does the
 * writing — keep the copy on that side of the line, there is no native writer.
 *
 * Every snippet here is complete: the key is masked on screen but real on the
 * clipboard, so a copied block works as pasted.
 */
export function AgentSetupCard({ mcpUrl, apiKey }: { mcpUrl: string; apiKey: ApiKeyState }) {
  const [clientId, setClientId] = useState(MCP_CLIENTS[0].id);

  const client =
    MCP_CLIENTS.find((candidate) => {
      return candidate.id === clientId;
    }) ?? MCP_CLIENTS[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Connect your AI agent</CardTitle>
        <CardDescription>
          Zilfu speaks MCP. Point Claude Code, Cursor, or any MCP client at this endpoint and it can
          list your accounts, draft posts into your queue, and set your posting times — signed in
          with the key above.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">MCP endpoint</span>
          <CopyBlock label="MCP endpoint" value={mcpUrl} />
        </div>

        <Tabs
          value={client.id}
          onValueChange={(next) => {
            return setClientId(next as typeof clientId);
          }}
          className="min-w-0"
        >
          <TabsList aria-label="MCP client" className="max-w-full overflow-x-auto">
            {MCP_CLIENTS.map((candidate) => {
              return (
                <TabsTrigger key={candidate.id} value={candidate.id} className="flex-none">
                  {candidate.label}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">{client.instruction}</span>
          <CopyBlock
            label={client.label}
            value={client.snippet(mcpUrl, apiKey.display)}
            onCopy={() => {
              return apiKey.copy((plain) => {
                return client.snippet(mcpUrl, plain);
              });
            }}
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Using another client?{" "}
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
