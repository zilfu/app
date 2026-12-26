import { Link, router } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { ExternalLinkIcon, TriangleAlertIcon, VenetianMaskIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { PinnedBanners } from "@/shared/hooks/use-app-banners";
import { cn } from "@/shared/lib/utils";

/** The height of one banner. The layout moves down by this much for each one. */
export const APP_BANNER_HEIGHT = "2.5rem";

/**
 * The banners at the top of the window.
 *
 * They can't be dismissed, because each shows a problem that is still there.
 */
export function AppBanners({ banners }: { banners: PinnedBanners }) {
  return (
    <div className="fixed inset-x-0 top-0 z-50">
      {banners.impersonating && <ImpersonationBanner name={banners.impersonatedName} />}
      {banners.paymentFailed && <PaymentFailedBanner />}
      {banners.platformIncidents.length > 0 && (
        <PlatformIncidentBanner incidents={banners.platformIncidents} />
      )}
    </div>
  );
}

function PlatformIncidentBanner({ incidents }: { incidents: PinnedBanners["platformIncidents"] }) {
  const names = [
    ...new Set(
      incidents.map((incident) => {
        return incident.name;
      }),
    ),
  ];

  const subject =
    names.length === 1
      ? names[0]
      : names.length === 2
        ? names.join(" and ")
        : `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;

  const source = incidents[0];

  return (
    <AppBanner className="bg-amber-600">
      <div className="flex min-w-0 items-center gap-2">
        <TriangleAlertIcon className="size-4 shrink-0" />
        <p className="truncate">
          <span className="font-medium">{subject} API disruption.</span>{" "}
          <span className="hidden text-white/85 sm:inline">Publishing may be delayed.</span>
        </p>
      </div>
      <Button asChild variant="secondary" className="shrink-0">
        <a href={source.source_url} target="_blank" rel="noreferrer">
          View status
          <ExternalLinkIcon className="size-3" />
        </a>
      </Button>
    </AppBanner>
  );
}

function AppBanner({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex h-10 items-center justify-between gap-3 px-4 text-sm text-white",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * A failed payment.
 *
 * The plan stays active while Stripe retries, so nothing else in the app shows it.
 */
function PaymentFailedBanner() {
  return (
    <AppBanner className="bg-destructive">
      <div className="flex min-w-0 items-center gap-2">
        <TriangleAlertIcon className="size-4 shrink-0" />
        <p className="truncate">
          <span className="font-medium">Payment failed.</span>{" "}
          <span className="hidden text-white/85 sm:inline">
            Your plan keeps working while the card is retried, then it cancels.
          </span>
        </p>
      </div>
      <Button asChild variant="secondary" className="shrink-0">
        <Link href="/settings/subscription">Update card</Link>
      </Button>
    </AppBanner>
  );
}

/** The account an administrator is signed in as. */
function ImpersonationBanner({ name }: { name?: string }) {
  return (
    <AppBanner className="bg-violet-600">
      <div className="flex min-w-0 items-center gap-2">
        <VenetianMaskIcon className="size-4 shrink-0" />
        <p className="truncate font-medium">{name ? `Impersonating ${name}` : "Impersonating"}</p>
      </div>
      <Button
        variant="secondary"
        className="shrink-0"
        onClick={() => {
          return router.post("/backoffice/impersonate/stop");
        }}
      >
        Stop
      </Button>
    </AppBanner>
  );
}
