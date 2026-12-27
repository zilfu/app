import { Badge } from "@zilfu/design/badge";
import { Button } from "@zilfu/design/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { ChevronDownIcon } from "lucide-react";
import { Fragment, useState } from "react";
import { DATA_TABLE_CLASS, DATA_TABLE_HEADER_CLASS } from "@/components/data-table";
import { formatCalendarDateTime } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";
import { platformNetworkName } from "@/shared/platforms/registry";
import { useSocials } from "@/shared/platforms/use-socials";
import type { BackofficeWebhookEvent, BackofficeWebhookEventKind } from "../types";

const KIND: Record<
  BackofficeWebhookEventKind,
  { label: string; variant: "success" | "warning" | "destructive" | "outline" }
> = {
  received: { label: "Received", variant: "success" },
  sync_caught: { label: "Missed", variant: "warning" },
  invalid_signature: { label: "Bad signature", variant: "destructive" },
  verification: { label: "Handshake", variant: "outline" },
};

/** Get what happened in an event, in a few words. */
function summary(event: BackofficeWebhookEvent): string {
  switch (event.kind) {
    case "invalid_signature":
      return "Rejected";
    case "verification":
      return (event.payload as { verified?: boolean } | null)?.verified ? "Accepted" : "Refused";
    default:
      return event.events_count === 0
        ? "No comments"
        : `${event.events_count.toLocaleString()} ${event.events_count === 1 ? "comment" : "comments"}`;
  }
}

/** The webhook events, newest first. A row opens to show its payload. */
export function WebhookEventsTable({ events }: { events: BackofficeWebhookEvent[] }) {
  const { socials } = useSocials();
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <Table aria-label="Webhook events" className={cn("min-w-[50rem]", DATA_TABLE_CLASS)}>
      <TableHeader className={DATA_TABLE_HEADER_CLASS}>
        <TableRow>
          <TableHead>Platform</TableHead>
          <TableHead className="w-44">Event</TableHead>
          <TableHead className="w-44">Result</TableHead>
          <TableHead className="w-52">Time</TableHead>
          <TableHead className="w-16" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {events.map((event) => {
          const kind = KIND[event.kind];
          const name = platformNetworkName(event.platform);
          const open = expanded === event.id;

          const social = socials.find((platform) => {
            return platform.id === event.platform;
          });

          return (
            <Fragment key={event.id}>
              {/* The button's clicks and key presses reach the row, so only the row toggles. */}
              <TableRow
                className="cursor-pointer"
                onClick={() => {
                  return setExpanded(open ? null : event.id);
                }}
              >
                <TableCell>
                  <span className="flex min-w-0 items-center gap-2.5">
                    {social && (
                      <social.icon aria-hidden className={cn("size-4 shrink-0", social.color)} />
                    )}
                    <span className="truncate text-sm font-medium">{name}</span>
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={kind.variant} className="font-normal">
                    {kind.label}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground tabular-nums">
                  {summary(event)}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatCalendarDateTime(event.created_at)}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-expanded={open}
                    aria-label={`Payload of the ${name} event`}
                  >
                    <ChevronDownIcon className={cn("transition-transform", open && "rotate-180")} />
                  </Button>
                </TableCell>
              </TableRow>
              {open && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="pt-1 pb-4">
                    <pre className="max-h-96 overflow-auto rounded-lg border bg-muted/50 p-3 font-mono text-xs leading-relaxed">
                      {event.payload === null
                        ? "No payload"
                        : JSON.stringify(event.payload, null, 2)}
                    </pre>
                  </TableCell>
                </TableRow>
              )}
            </Fragment>
          );
        })}
      </TableBody>
    </Table>
  );
}
