import { createTelemetry } from "@zilfu/telemetry";
import { readTelemetrySettings } from "~/lib/telemetry-config";

const settings = readTelemetrySettings();

// Nothing starts until ConsentManager runs in the browser.
export const telemetry = createTelemetry({
  surface: "landing",
  cookieDomain: settings.cookieDomain || "zilfu.app",
  posthog: {
    key: settings.posthogKey || undefined,
    apiHost: settings.posthogHost || "https://eu.i.posthog.com",
    uiHost: "https://eu.posthog.com",
  },
  metaPixelId: settings.metaPixelId || undefined,
});
