import { Badge } from "@zilfu/design/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@zilfu/design/card";
import { relativeTime } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";
import { platformNetworkName } from "@/shared/platforms/registry";
import { useSocials } from "@/shared/platforms/use-socials";
import type { BackofficeWebhookPlatform } from "../types";

const STATUS: Record<
  BackofficeWebhookPlatform["status"],
  { label: string; variant: "success" | "warning" | "destructive" | "outline"; title: string }
> = {
  ok: { label: "Healthy", variant: "success", title: "Received in the last 24 hours." },
  warn: { label: "Quiet", variant: "warning", title: "Nothing received for a day." },
  dead: { label: "Down", variant: "destructive", title: "Nothing received for 3 days." },
  missing: {
    label: "Missing comments",
    variant: "destructive",
    title: "The hourly sync found comments that no webhook delivered.",
  },
  unknown: { label: "No data", variant: "outline", title: "Not enough to tell." },
};

/** The health of a platform's webhooks over the last 7 days. */
export function WebhookPlatformCard({ platform }: { platform: BackofficeWebhookPlatform }) {
  const { socials } = useSocials();
  const status = STATUS[platform.status];
  const name = platformNetworkName(platform.platform);

  const social = socials.find((entry) => {
    return entry.id === platform.platform;
  });

  const problems = [
    { label: "Missed comments", count: platform.sync_caught_7d },
    { label: "Bad signatures", count: platform.invalid_signature_7d },
  ].filter((problem) => {
    return problem.count > 0;
  });

  return (
    <Card role="article" aria-label={`${name}: ${status.label}`} className="gap-3">
      <CardHeader className="gap-3">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <CardTitle className="flex min-w-0 items-center gap-2.5">
            {social && <social.icon className={cn("size-5 shrink-0", social.color)} />}
            <span className="truncate">{name}</span>
          </CardTitle>
          <Badge variant={status.variant} title={status.title} className="font-normal">
            {status.label}
          </Badge>
        </div>

        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-3xl leading-none font-semibold tracking-tight tabular-nums">
            {platform.received_7d.toLocaleString()}
          </span>
          <span className="text-xs text-muted-foreground">received in 7 days</span>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-3">
        <dl className="flex flex-wrap gap-1.5">
          <Badge variant="secondary" asChild>
            <div>
              <dt className="font-normal text-muted-foreground">Last 24 hours</dt>
              <dd className="font-mono tabular-nums">{platform.received_24h.toLocaleString()}</dd>
            </div>
          </Badge>
          {problems.map((problem) => {
            return (
              <Badge key={problem.label} variant="secondary" asChild>
                <div>
                  <span className="size-1.5 shrink-0 rounded-full bg-destructive" />
                  <dt className="font-normal text-muted-foreground">{problem.label}</dt>
                  <dd className="font-mono tabular-nums">{problem.count.toLocaleString()}</dd>
                </div>
              </Badge>
            );
          })}
        </dl>
        <p className="text-xs text-muted-foreground">
          {platform.last_received_at
            ? `Last received ${relativeTime(platform.last_received_at)}`
            : "Nothing received in 30 days"}
        </p>
      </CardContent>
    </Card>
  );
}
