import type { EventProperties, TelemetryConfig } from "./types";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  push?: Fbq;
  queue?: unknown[][];
  loaded?: boolean;
  version?: string;
  disablePushState?: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

function installPixel(pixelId: string): void {
  if (!window.fbq) {
    const queue: unknown[][] = [];

    const fbq: Fbq = (...args) => {
      if (fbq.callMethod) {
        fbq.callMethod(...args);
      } else {
        queue.push(args);
      }
    };

    fbq.push = fbq;
    fbq.queue = queue;
    fbq.loaded = true;
    fbq.version = "2.0";
    window.fbq = fbq;
    // oxlint-disable-next-line eslint/no-underscore-dangle -- Meta's bootstrap alias
    window._fbq = fbq;

    const script = document.createElement("script");

    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }

  // The pixel would otherwise report every navigation and click.
  window.fbq.disablePushState = true;
  window.fbq("set", "autoConfig", false, pixelId);
  window.fbq("init", pixelId);
}

/**
 * Create the Meta tracker.
 *
 * Every event contains the page's URL. Those of the app are private, so the pixel only
 * loads there to report an event.
 */
export function createMetaTracker(config: TelemetryConfig) {
  const pixelId = config.disabled ? undefined : config.metaPixelId;
  const tracksPages = config.surface === "landing";
  let loaded = false;
  let granted = false;
  let lastPage: string | null = null;

  function load(): boolean {
    if (!granted || !pixelId) {
      return false;
    }

    if (!loaded) {
      loaded = true;
      installPixel(pixelId);
    }

    return true;
  }

  function pageview(url: string): void {
    if (tracksPages && url !== lastPage && load()) {
      lastPage = url;
      window.fbq?.("track", "PageView");
    }
  }

  return {
    pageview,
    /** Returns whether a running pixel was revoked, which needs a reload. */
    applyConsent(next: boolean): boolean {
      granted = next;

      if (granted) {
        // Report the page that is already open.
        pageview(window.location.href);

        return false;
      }

      if (loaded) {
        window.fbq?.("consent", "revoke");
      }

      return loaded;
    },
    /** Returns false without consent. */
    capture(name: string, properties: EventProperties = {}, eventId?: string): boolean {
      if (!load()) {
        return false;
      }

      window.fbq?.("track", name, properties, eventId ? { eventID: eventId } : {});

      return true;
    },
  };
}
