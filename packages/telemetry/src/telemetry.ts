import { consentManifest, readStoredConsent, writeStoredConsent } from "./consent";
import { purgeVendorStorage, resolveCookieDomain } from "./cookies";
import { createMetaTracker } from "./meta";
import { createPostHogTracker } from "./posthog";
import type {
  ConsentSnapshot,
  ConsentCategory,
  ConsentState,
  EventProperties,
  StoredConsent,
  TelemetryConfig,
  TelemetryUser,
} from "./types";

const SERVER_SNAPSHOT: ConsentSnapshot = { ready: false, consent: null, settingsOpen: false };

function sameConsent(left: ConsentState | null, right: ConsentState | null): boolean {
  return (
    left === right ||
    (left !== null &&
      right !== null &&
      left.analytics === right.analytics &&
      left.marketing === right.marketing)
  );
}

/** Creating a controller is SSR-safe. Only start() and browser actions touch the DOM. */
export function createTelemetry(config: TelemetryConfig) {
  let snapshot = SERVER_SNAPSHOT;
  let started = false;
  let cookieDomain: string | undefined;
  let analytics: ReturnType<typeof createPostHogTracker> | undefined;
  let lastPage: string | null = null;
  const asksForMarketing = Boolean(config.metaPixelId);
  const meta = createMetaTracker(config);
  const listeners = new Set<() => void>();

  function storedChoice(): StoredConsent | null {
    const stored = readStoredConsent();

    // A choice made before the pixel was configured never covered marketing, so ask again.
    return asksForMarketing && stored?.marketing === undefined ? null : stored;
  }

  function publish(next: ConsentSnapshot): void {
    snapshot = next;
    for (const listener of listeners) {
      listener();
    }
  }

  function apply(consent: ConsentState | null): void {
    if (snapshot.ready && sameConsent(snapshot.consent, consent)) {
      return;
    }

    // Clear stale identifiers before SDK initialization, including domain cookies.
    const revoked = (consentManifest.categories as ConsentCategory[]).filter((category) => {
      return !consent?.[category] && (category !== "marketing" || asksForMarketing);
    });

    // Revoke before clearing cookies, so the running pixel cannot write them back.
    const pixelRevoked = meta.applyConsent(consent?.marketing ?? false);

    purgeVendorStorage(revoked, cookieDomain);
    void analytics?.applyConsent(consent?.analytics ?? false);

    publish({ ...snapshot, ready: true, consent });

    if (pixelRevoked) {
      window.location.reload();
    }
  }

  function refreshConsent(): void {
    if (started) {
      const stored = storedChoice();

      apply(stored ? { analytics: stored.analytics, marketing: stored.marketing } : null);
    }
  }

  function onVisibilityChange(): void {
    if (document.visibilityState === "visible") {
      refreshConsent();
    }
  }

  function start(): void {
    if (started || typeof window === "undefined") {
      return;
    }

    started = true;
    cookieDomain = resolveCookieDomain(config.cookieDomain);
    analytics ??= createPostHogTracker(config, cookieDomain);
    const stored = storedChoice();

    if (stored && cookieDomain) {
      writeStoredConsent(stored, cookieDomain, stored.ts);
    }

    apply(stored ? { analytics: stored.analytics, marketing: stored.marketing } : null);
    window.addEventListener("focus", refreshConsent);
    window.addEventListener("pageshow", refreshConsent);
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  function stop(): void {
    if (!started) {
      return;
    }

    started = false;
    window.removeEventListener("focus", refreshConsent);
    window.removeEventListener("pageshow", refreshConsent);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  }

  return {
    asksForMarketing,
    start,
    stop,
    getSnapshot: () => {
      return snapshot;
    },
    getServerSnapshot: () => {
      return SERVER_SNAPSHOT;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    setConsent(consent: ConsentState): void {
      start();
      writeStoredConsent(consent, cookieDomain);
      apply(consent);
      publish({ ...snapshot, settingsOpen: false });
    },
    openSettings(): void {
      start();
      refreshConsent();
      publish({ ...snapshot, settingsOpen: true });
    },
    closeSettings(): void {
      publish({ ...snapshot, settingsOpen: false });
    },
    identify(user: TelemetryUser | null): void {
      start();
      refreshConsent();
      void analytics?.identify(user);
    },
    capture(name: string, properties?: EventProperties): void {
      start();
      refreshConsent();
      void analytics?.capture(name, properties);
    },
    pageview(url: string): void {
      start();
      refreshConsent();
      if (lastPage === url) {
        return;
      }

      lastPage = url;
      void analytics?.capture("$pageview", { $current_url: url });
      meta.pageview(url);
    },
    /** Returns false until marketing consent, so the caller can retry when consent changes. */
    captureMeta(name: string, properties?: EventProperties, eventId?: string): boolean {
      start();
      refreshConsent();

      return meta.capture(name, properties, eventId);
    },
  };
}

export type Telemetry = ReturnType<typeof createTelemetry>;
