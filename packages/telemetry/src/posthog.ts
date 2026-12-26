import type { PostHog } from "posthog-js";
import type { EventProperties, TelemetryConfig, TelemetryUser } from "./types";

export function createPostHogTracker(config: TelemetryConfig, cookieDomain?: string) {
  let clientPromise: Promise<PostHog | null> | undefined;
  let loadedClient: PostHog | undefined;
  let granted = false;
  let user = config.user;
  let appliedConsent: boolean | undefined;
  let identifiedId: string | null = null;
  let capturingPageview = false;

  function sync(client: PostHog, refreshConsent = false): void {
    // Clearing the storage can also remove PostHog's own opt-out.
    if (appliedConsent !== granted || (refreshConsent && !granted)) {
      if (granted) {
        client.opt_in_capturing();
      } else {
        // Reset the user, even when the opt-out is already gone.
        if (appliedConsent === true || client.get_property("$user_id")) {
          client.reset(true);
        }

        client.opt_out_capturing();
        identifiedId = null;
      }

      appliedConsent = granted;
      client.register({ surface: config.surface });
    }

    if (granted && user !== undefined) {
      if (user) {
        if (user.id !== identifiedId) {
          client.identify(user.id, { email: user.email, name: user.name });
        }
      } else if (identifiedId || client.get_property("$user_id")) {
        client.reset();
        client.register({ surface: config.surface });
      }

      identifiedId = user?.id ?? null;
    }
  }

  function load(): Promise<PostHog | null> {
    const options = config.posthog;
    const key = options?.key;

    if (config.disabled || !options || !key) {
      return Promise.resolve(null);
    }

    clientPromise ??= import("posthog-js")
      .then(({ default: client }) => {
        client.init(key, {
          api_host: options.apiHost,
          ui_host: options.uiHost,
          capture_pageview: false,
          capture_pageleave: true,
          // PostHog can report a page view when the consent changes, but our router
          // reports them all.
          before_send: (event) => {
            return event?.event === "$pageview" && !capturingPageview ? null : event;
          },
          persistence: "localStorage+cookie",
          cross_subdomain_cookie: Boolean(cookieDomain),
          // No cookies until analytics is allowed.
          cookieless_mode: "on_reject",
        });
        loadedClient = client;
        sync(client);

        return client;
      })
      .catch(() => {
        // Analytics must not break the page when it is blocked.
        clientPromise = undefined;

        return null;
      });

    return clientPromise;
  }

  return {
    async applyConsent(next: boolean): Promise<void> {
      granted = next;
      if (loadedClient) {
        sync(loadedClient, true);

        return;
      }

      const client = await load();

      if (client) {
        sync(client);
      }
    },
    async identify(next: TelemetryUser | null): Promise<void> {
      user = next;
      const client = await load();

      if (client) {
        sync(client);
      }
    },
    async capture(name: string, properties?: EventProperties): Promise<void> {
      const client = await load();

      if (client) {
        sync(client);
        capturingPageview = name === "$pageview";
        try {
          client.capture(name, { ...properties, surface: config.surface });
        } finally {
          capturingPageview = false;
        }
      }
    },
  };
}
