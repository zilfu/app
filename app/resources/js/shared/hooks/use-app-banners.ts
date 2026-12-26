import { usePage } from "@inertiajs/react";
import type { PlatformIncident } from "@/shared/types";
import { usePermissions } from "./use-permissions";

export interface PinnedBanners {
  impersonating: boolean;
  /** The name of the impersonated user. */
  impersonatedName?: string;
  /** Whether a payment failed. Only set for the owner, who can fix it. */
  paymentFailed: boolean;
  /** The confirmed incidents of the platforms this space uses. */
  platformIncidents: PlatformIncident[];
  /** The number of banners, to make room for them. */
  count: number;
}

/**
 * The banners to show at the top of the window.
 *
 * The layout and the banners both use this, so they always agree on the count.
 */
export function useAppBanners(): PinnedBanners {
  const { impersonating, auth, quota, platform_incidents: platformIncidents } = usePage().props;
  const { isOwner } = usePermissions();

  // Only for the owner, because nobody else can open the billing page.
  const paymentFailed = isOwner && (quota?.past_due ?? false);

  return {
    impersonating,
    impersonatedName: auth.user?.name,
    paymentFailed,
    platformIncidents,
    count:
      (impersonating ? 1 : 0) + (paymentFailed ? 1 : 0) + (platformIncidents.length > 0 ? 1 : 0),
  };
}
