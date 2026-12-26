/**
 * The telemetry settings of the browser.
 *
 * They are read on each request, so the built image contains no keys.
 */
export interface TelemetrySettings {
  posthogKey: string | null;
  posthogHost: string | null;
  metaPixelId: string | null;
  cookieDomain: string | null;
}

declare global {
  interface Window {
    __ZILFU_TELEMETRY__?: Partial<TelemetrySettings>;
  }
}

/** Get the script that puts the settings on the page. */
export function telemetryScript(settings: TelemetrySettings) {
  // Escaped, so a value can't close the script tag.
  return `window.__ZILFU_TELEMETRY__ = ${JSON.stringify(settings).replace(/</g, "\\u003c")};`;
}

/** Get the settings from the page. Empty while rendering on the server. */
export function readTelemetrySettings(): Partial<TelemetrySettings> {
  // oxlint-disable-next-line eslint/no-underscore-dangle -- public configuration from the server
  return typeof window === "undefined" ? {} : (window.__ZILFU_TELEMETRY__ ?? {});
}
