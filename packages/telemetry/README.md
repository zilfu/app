# @zilfu/telemetry

Shared browser consent, PostHog, Meta Pixel, and React consent UI for the Laravel app and landing.
Each application creates one controller with explicit public configuration. Construction is safe
during SSR; `ConsentManager` starts the controller after mounting. Both consent surfaces use `@zilfu/design` components and inherit the host theme.
Include `packages/telemetry/src` in each app's Tailwind sources.

```tsx
import { createTelemetry } from "@zilfu/telemetry";
import { ConsentManager } from "@zilfu/telemetry/react";

const telemetry = createTelemetry({
  surface: "landing",
  cookieDomain: "zilfu.app",
  posthog: {
    key: "public-project-token",
    apiHost: "https://eu.i.posthog.com",
    uiHost: "https://eu.posthog.com",
  },
  metaPixelId: "public-pixel-id",
});

// Render once at the application root.
<ConsentManager telemetry={telemetry} privacyUrl="/privacy" />;
```

## Ownership

- The controller owns consent persistence, vendor loading, withdrawal, and settings state.
- Router adapters call `pageview(window.location.href)` on initial render and navigation.
  Automatic PostHog pageviews, including those emitted by consent transitions, are filtered;
  repeated consecutive URLs are deduplicated. Page-leave tracking remains enabled.
- Laravel supplies identity with `identify(user)` or `identify(null)` and disables tracking
  while impersonating. Landing leaves identity unspecified, preserving consented cross-host identity.
- The Meta pixel reports page views on the landing site only. App addresses can hold private data or
  tokens and every Meta event carries the page's address, so in the app the pixel loads only to
  report an event. Its own route and click tracking is off.
- Laravel owns sign-ups and the Conversions API. Its browser adapter passes the `signed_up` event's
  id to `captureMeta("CompleteRegistration", {}, eventId)`, so Meta counts the browser and server
  events as one. The method returns false until marketing consent, so the adapter can wait for it.
- Product events use `capture(name, properties)`; PostHog receives a `surface` property on events.

## Consent contract and migration

`consent.json` is read by TypeScript and `App\Support\CookieConsent`. Keep it in the PHP runtime
image as well as the browser builds. Bump its version when a category or covered vendor is added.
Version 4 added `marketing`. It is offered and saved only where a pixel is configured. A choice saved
without it stays valid until a pixel is configured, and then the visitor is asked again.

On `zilfu.app` hosts, consent uses a parent-domain cookie. Existing host-only choices migrate with
their original timestamp and expiry. Choices expire one year after they were saved, including on
the server. The latest valid choice wins across duplicate cookies; a conflicting tie
uses rejection. Malformed or stale duplicates require a new choice. The configured domain is ignored
on unrelated preview hosts and localhost. Cookies do not share consent across different root domains.

The controller rechecks cookies on focus, page visibility, browser history restoration, and tracking
calls. Withdrawal clears current-host and configured-domain vendor cookies and local analytics
storage. Withdrawing marketing also revokes a running pixel and reloads the page to remove its script.

PostHog retains Zilfu's cookieless `on_reject` behavior before analytics permission and after rejection.
Identified, persistent analytics requires analytics consent.
Meta loads only with marketing consent. The PostHog project's cookieless server hash setting must remain enabled.

## Deployment

Both apps use the same PostHog project and Meta pixel, and read the same variables at runtime, so no key is
built into an image.

- The app reads `POSTHOG_KEY`, `POSTHOG_HOST`, `META_PIXEL_ID` and `TELEMETRY_COOKIE_DOMAIN` from
  `app/config/telemetry.php`. Without a PostHog key or a pixel, the consent banner stays off.
- `META_CONVERSIONS_API_TOKEN` also reports sign-ups from the server, and the first payment of
  people who allowed marketing when they signed up. It is a secret: only the app reads it, and it
  never reaches the browser or the landing site.
- The landing site reads them on the server (`landing/app/lib/telemetry-config.server.ts`) and puts
  them on each page. `POSTHOG_HOST` is the PostHog API host or a reverse proxy, defaulting to
  `https://eu.i.posthog.com`; `TELEMETRY_COOKIE_DOMAIN` defaults to `zilfu.app`.

Run `pnpm --filter @zilfu/telemetry test` and `pnpm --filter @zilfu/telemetry typecheck` for package checks.
