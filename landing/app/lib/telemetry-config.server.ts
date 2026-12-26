import type { TelemetrySettings } from "~/lib/telemetry-config";

/** Get the settings from the same variables as the app's config/telemetry.php. */
export function telemetrySettings(): TelemetrySettings {
  return {
    posthogKey: process.env.POSTHOG_KEY || null,
    posthogHost: process.env.POSTHOG_HOST || null,
    metaPixelId: process.env.META_PIXEL_ID || null,
    cookieDomain: process.env.TELEMETRY_COOKIE_DOMAIN || null,
  };
}
