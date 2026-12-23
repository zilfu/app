import { Alert, AlertAction, AlertDescription, AlertTitle } from "@zilfu/design/alert";
import { Button } from "@zilfu/design/button";
import { Input } from "@zilfu/design/input";
import { CheckCircle2Icon } from "lucide-react";
import { useClipboard } from "@/shared/hooks/use-clipboard";

/** One-time reveal of a freshly created webhook's signing secret. */
export function WebhookSecretAlert({ secret }: { secret: string }) {
  const { copied, copy } = useClipboard();

  return (
    <Alert variant="default">
      <CheckCircle2Icon />
      <AlertTitle>Your webhook signing secret. Copy it now — it won't be shown again.</AlertTitle>
      <AlertDescription>
        <Input
          readOnly
          value={secret}
          aria-label="Webhook signing secret"
          className="mt-1 font-mono text-xs md:text-xs"
        />
      </AlertDescription>
      <AlertAction>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            return copy(secret);
          }}
        >
          {copied ? "Copied!" : "Copy"}
        </Button>
      </AlertAction>
    </Alert>
  );
}
