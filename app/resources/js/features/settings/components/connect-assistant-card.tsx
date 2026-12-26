import { Card } from "@zilfu/design/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import { TerminalIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AssistantLogo } from "@/components/assistant-logo";
import { cn } from "@/shared/lib/utils";
import { MCP_CLIENTS } from "../domain/mcp-clients";
import type { McpClient } from "../domain/mcp-clients";
import { CopyBlock } from "./copy-block";

/**
 * The in-app door to MCP. Zilfu drives the scheduling; the agent does the
 * writing — keep the copy on that side of the line, there is no native writer.
 *
 * It deliberately shows no key. An assistant is given the address, sends the
 * person to Zilfu's own approval screen, and gets access they can end in the
 * list of connected ones without touching anything else they connected.
 */
export function ConnectAssistantCard({ title, mcpUrl }: { title: string; mcpUrl: string }) {
  return (
    <Card className="py-0">
      <Tabs
        defaultValue={MCP_CLIENTS[0].id}
        orientation="vertical"
        className="gap-0 md:flex-row md:items-stretch"
      >
        <div className="flex shrink-0 flex-col gap-2 border-b p-3 md:w-72 md:border-r md:border-b-0">
          <h2 className="px-2 pt-1 eyebrow text-muted-foreground">{title}</h2>
          <TabsList
            aria-label="Assistant"
            className="grid h-auto w-full grid-cols-2 gap-0.5 rounded-none shadow-none md:flex md:flex-col"
          >
            {MCP_CLIENTS.map((client) => {
              return (
                <ClientTab
                  key={client.id}
                  id={client.id}
                  label={client.label}
                  place={client.place}
                  logo={<AssistantLogo name={client.label} className="size-4.5" />}
                />
              );
            })}
            {/* Not an MCP client: it is for scripts, and for agents that run commands. */}
            <ClientTab
              id="zilfu-cli"
              label="Zilfu CLI"
              place="Scripts and other agents"
              logo={<TerminalIcon className="size-4.5 text-foreground" />}
            />
          </TabsList>
        </div>

        {MCP_CLIENTS.map((client) => {
          return (
            <ClientPanel key={client.id} id={client.id} title={`Add Zilfu to ${client.label}`}>
              <McpClientSetup client={client} mcpUrl={mcpUrl} />
            </ClientPanel>
          );
        })}
        <ClientPanel id="zilfu-cli" title="Use the Zilfu CLI">
          <CopyBlock label="CLI" value="npx @zilfu/cli login --web" />
          <Steps
            steps={["Run this in your terminal.", "Approve on the Zilfu screen that opens."]}
          />
          <p className="text-xs text-muted-foreground">
            It lists spaces, accounts, posts and analytics, and creates posts, media and slots. On a
            server without a browser?{" "}
            <DocsLink path="cli-getting-started">Sign in with your API key</DocsLink>.
          </p>
        </ClientPanel>
      </Tabs>
    </Card>
  );
}

function McpClientSetup({ client, mcpUrl }: { client: McpClient; mcpUrl: string }) {
  return (
    <>
      {client.snippet ? (
        <CopyBlock label={`${client.label} setup`} value={client.snippet(mcpUrl)} />
      ) : (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Address</span>
          <CopyBlock label="address" value={mcpUrl} />
        </div>
      )}

      <Steps steps={client.steps} />

      <p className="text-xs text-muted-foreground">
        You approve it once, in the browser. There is no key to copy, and you can disconnect it here
        at any time. Using something else, or a client that asks for a key?{" "}
        <DocsLink path="mcp-connecting">See the setup guide</DocsLink>.
      </p>
    </>
  );
}

/** The design system's tab, laid flat: these are rows of a list, not segments of a bar. */
function ClientTab({
  id,
  label,
  place,
  logo,
}: {
  id: string;
  label: string;
  place: string;
  logo: ReactNode;
}) {
  return (
    <TabsTrigger
      value={id}
      aria-label={label}
      className={cn(
        "h-11 min-w-0 flex-none justify-start gap-2.5 rounded-lg border-0 bg-transparent px-2 text-sm text-foreground md:h-12 md:w-full md:gap-3",
        "first:rounded-l-lg last:rounded-r-lg active:not-disabled:translate-y-0",
      )}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border bg-card">
        {logo}
      </span>
      <span className="flex min-w-0 flex-col items-start">
        <span className="max-w-full truncate">{label}</span>
        <span className="hidden max-w-full truncate text-xs font-normal text-muted-foreground md:block">
          {place}
        </span>
      </span>
    </TabsTrigger>
  );
}

function ClientPanel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <TabsContent value={id} className="flex min-w-0 flex-col gap-4 p-5 md:p-6">
      <h3 className="text-base font-medium">{title}</h3>
      {children}
    </TabsContent>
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

function DocsLink({ path, children }: { path: string; children: ReactNode }) {
  return (
    <a
      href={`https://zilfu.app/docs/${path}`}
      target="_blank"
      rel="noreferrer"
      className="font-medium text-foreground underline underline-offset-4"
    >
      {children}
    </a>
  );
}
