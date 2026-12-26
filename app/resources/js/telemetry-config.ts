import type { TelemetryUser } from "@zilfu/telemetry";

/** The settings the server puts on the page. */
interface TelemetryPageConfig {
  privacyUrl?: string;
  user?: TelemetryUser | null;
  disabled?: boolean;
  /** Whether this is a client's connect page, where no third-party code may run. */
  clientPage?: boolean;
  /** Empty unless the server sets them. */
  posthogKey?: string | null;
  posthogHost?: string;
  metaPixelId?: string | null;
  sentryDsn?: string | null;
  crispWebsiteId?: string | null;
  cookieDomain?: string | null;
}

declare global {
  interface Window {
    __ZILFU_TELEMETRY__?: TelemetryPageConfig;
  }
}

export function telemetryConfig(): TelemetryPageConfig {
  // oxlint-disable-next-line eslint/no-underscore-dangle -- public configuration from Blade
  return window.__ZILFU_TELEMETRY__ ?? {};
}
