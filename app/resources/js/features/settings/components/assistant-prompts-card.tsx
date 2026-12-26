import { Button } from "@zilfu/design/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useClipboard } from "@/shared/hooks/use-clipboard";

/** Each one needs nothing but the MCP tools, so it works in any assistant as pasted. */
const PROMPTS = [
  "Look at my best posts from last month and draft five for next week.",
  "What goes out this week, and which posting times are still free?",
  "Write a post about what's new this week and schedule it for the next free time on every account.",
];

/** What to say to an assistant once it is connected: the page's answer to "now what?". */
export function AssistantPromptsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Things to ask</CardTitle>
        <CardDescription>Copy one into your assistant to start.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {PROMPTS.map((prompt) => {
            return <PromptRow key={prompt} prompt={prompt} />;
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function PromptRow({ prompt }: { prompt: string }) {
  const { copied, copy } = useClipboard();

  return (
    <li className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-0">
      <span className="min-w-0 text-sm text-pretty">{prompt}</span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={copied ? `Copied: ${prompt}` : `Copy: ${prompt}`}
        onClick={() => {
          return copy(prompt);
        }}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </li>
  );
}
