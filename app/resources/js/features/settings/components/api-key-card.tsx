import { Button } from "@zilfu/design/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import { Input } from "@zilfu/design/input";
import { CheckIcon, CopyIcon, EyeIcon, EyeOffIcon, RefreshCwIcon } from "lucide-react";
import { useState } from "react";
import { formatDateTime } from "@/shared/lib/dates";
import type { ApiKeyState } from "../use-cases/use-api-key";

/**
 * The key itself. It is the first thing on the screen because it is the only
 * thing most people came for — the API, the CLI and MCP all take this one
 * string, and there is nothing to create before using them.
 */
export function ApiKeyCard({ apiKey }: { apiKey: ApiKeyState }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    if (await apiKey.copy()) {
      setCopied(true);
      setTimeout(() => {
        return setCopied(false);
      }, 2000);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your API key</CardTitle>
        <CardDescription>
          One key for the REST API, scripts, and tools that can't sign in through the browser. It
          can do whatever you can do — no more.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Input
          readOnly
          value={apiKey.display}
          aria-label="API key"
          className="font-mono text-xs md:text-xs"
          data-testid="api-key-value"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" onClick={apiKey.toggle}>
            {apiKey.revealed ? <EyeOffIcon /> : <EyeIcon />}
            {apiKey.revealed ? "Hide" : "Reveal"}
          </Button>
          <Button type="button" variant="outline" onClick={onCopy}>
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "Copied!" : "Copy"}
          </Button>
          <Button
            type="button"
            variant="outline"

            disabled={apiKey.busy}
            onClick={apiKey.rotate}
          >
            <RefreshCwIcon />
            Rotate
          </Button>
        </div>
        {apiKey.key ? (
          <p className="text-xs text-muted-foreground">
            Created {formatDateTime(apiKey.key.created_at)}
            {apiKey.key.last_used_at
              ? ` · Last used ${formatDateTime(apiKey.key.last_used_at)}`
              : " · Never used"}
          </p>
        ) : (
          /** No key on record — reading one mints it, so Reveal is the way in. */
          <p className="text-xs text-muted-foreground">No key yet. Reveal or copy to create one.</p>
        )}
      </CardContent>
    </Card>
  );
}
