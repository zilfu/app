import { Link } from "@inertiajs/react";
import { Alert, AlertDescription, AlertTitle } from "@zilfu/design/alert";
import { Button } from "@zilfu/design/button";
import {
  AlertTriangleIcon,
  ClockIcon,
  PauseCircleIcon,
  PlugZapIcon,
  SlashIcon,
} from "lucide-react";
import type { ComponentType } from "react";
import { reasonLabel } from "../domain/format";
import type { ReportCollection } from "../types";

type Variant = "default" | "destructive" | "info";

/** Get the message that explains why numbers are missing. */
function copy(collection: ReportCollection): {
  icon: ComponentType<{ className?: string }>;
  variant: Variant;
  title: string;
  body: string;
} | null {
  const reason = reasonLabel(collection.reason);
  const collected = collection.last_collected_at !== null;

  switch (collection.state) {
    case "ok":
      return null;

    case "disconnected":
      return {
        icon: PlugZapIcon,
        variant: "destructive",
        title: "This account needs reconnecting",
        body: "Everything collected before the connection lapsed is still shown, but nothing new is coming in.",
      };

    /** The reason and the remedy can differ, so mention both. */
    case "partial":
      return {
        icon: AlertTriangleIcon,
        variant: "destructive",
        title: "Some metrics are missing",
        body: [
          reason ??
            "Part of this account's metrics could not be collected, so they are shown as unavailable rather than as zero.",
          collection.remedy === "reconnect" && collection.reason !== "permission_missing"
            ? "Others are held up by something reconnecting the account fixes."
            : null,
        ]
          .filter(Boolean)
          .join(" "),
      };

    /** An account that never collected anything has no numbers to keep. */
    case "paused":
      return {
        icon: PauseCircleIcon,
        variant: "info",
        title: "Collection is paused for this network",
        body: collected
          ? "Nothing new is coming in. Everything below is what was collected before the pause — real figures, frozen at that point rather than blanked or shown as if they were current."
          : "Nothing new is coming in, and nothing was collected before the pause either — so there is nothing frozen underneath, and every metric reads as unavailable rather than as zero.",
      };

    /** With a known reason, the next sync would fail as well. */
    case "never_collected": {
      const blocked = reason !== null && collection.reason !== "not_collected_yet";

      return {
        icon: blocked ? AlertTriangleIcon : ClockIcon,
        variant: blocked ? "destructive" : "info",
        title: "Nothing has been collected yet",
        body: blocked
          ? `${reason} Until that is fixed, every sync fails the same way and no figures land.`
          : `Analytics are fetched every ${collection.cadence_hours} hours for posts published in the last ${collection.polling_window_days} days — the first numbers land after the next sync.`,
      };
    }

    case "unsupported":
      return {
        icon: SlashIcon,
        variant: "default",
        title: "Zilfu does not collect analytics for this network",
        body: "Posts still publish normally; there is simply no insights API behind them to read.",
      };
  }
}

export function CollectionBanner({ collection }: { collection: ReportCollection }) {
  const content = copy(collection);

  if (content === null) {
    return null;
  }

  const { icon: Icon, variant, title, body } = content;

  return (
    <Alert variant={variant}>
      <Icon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <span>{body}</span>
      </AlertDescription>
      {collection.remedy === "reconnect" && (
        <Button variant="outline" size="sm" className="mt-3 w-fit" asChild>
          <Link href="/settings/accounts">Reconnect account</Link>
        </Button>
      )}
    </Alert>
  );
}
