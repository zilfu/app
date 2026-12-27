import "../css/app.css";
import { createInertiaApp, type ResolvedComponent, router } from "@inertiajs/react";
import * as Sentry from "@sentry/react";
import { Toaster } from "@zilfu/design/sonner";
import { TooltipProvider } from "@zilfu/design/tooltip";
import { ConsentManager } from "@zilfu/telemetry/react";
import { resolvePageComponent } from "laravel-vite-plugin/inertia-helpers";
import { createRoot } from "react-dom/client";
import { ConfirmationProvider } from "@/components/confirmation-provider";
import { ErrorFallback } from "@/components/error-fallback";
import { initializeAppearance, useAppearance } from "@/shared/hooks/use-appearance";
import { keepComposerState } from "@/shared/hooks/use-create-post-dialog";
import { installDomGuards } from "@/shared/lib/dom-guards";
import { syncSentryIdentity } from "@/shared/lib/sentry-identity";
import { capture } from "./analytics";
import { createRegistrationTracker } from "./registration-tracking";
import { bootSupportChat } from "./support";
import { asksForConsent, privacyUrl, telemetry } from "./telemetry";
import { telemetryConfig } from "./telemetry-config";

function AppToaster() {
  const [theme] = useAppearance();

  return <Toaster theme={theme} position="bottom-center" />;
}

initializeAppearance();

// Keeps the app from crashing when the browser translates the page. Must run before the
// first render.
installDomGuards();

// Reports errors only, with nothing personal but the account id, so it needs no consent.
const { sentryDsn, clientPage } = telemetryConfig();

/** Remove the tokens that connect links, approval links and password resets carry in their URL. */
function redactTokens(url: string): string {
  return url
    .replace(/\/(connect|approve|oauth\/import)\/[^/?#]+/g, "/$1/[token]")
    .replace(/\/reset-password\/[^#]+/g, "/reset-password/[token]");
}

if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: import.meta.env.PROD ? "production" : "local",
    sendDefaultPii: false,
    beforeSend: (event) => {
      if (event.request?.url) {
        event.request.url = redactTokens(event.request.url);
      }

      return event;
    },
    beforeBreadcrumb: (breadcrumb) => {
      for (const key of ["from", "to", "url"] as const) {
        const value = breadcrumb.data?.[key];

        if (typeof value === "string" && breadcrumb.data) {
          breadcrumb.data[key] = redactTokens(value);
        }
      }

      return breadcrumb;
    },
  });
}

const appName = import.meta.env.VITE_APP_NAME || "Laravel";

// A client's page has no support chat, because its URL must stay private.
if (!clientPage) {
  void bootSupportChat();
}

// Events the server flashed for the browser to record.
//
// Their ids are remembered, because going back in the history shows the same props again.
type PhEvent = { id: string; name: string; properties?: Record<string, unknown> };

const capturedPhEventIds = new Set<string>();
const captureRegistration = createRegistrationTracker(telemetry);

function captureFlashedEvents(props: Record<string, unknown>): void {
  const flash = props.flash as { ph_events?: PhEvent[] | null } | undefined;

  for (const event of flash?.ph_events ?? []) {
    if (capturedPhEventIds.has(event.id)) {
      continue;
    }

    capturedPhEventIds.add(event.id);
    capture(event.name, event.properties);

    if (event.name === "signed_up") {
      captureRegistration(event.id);
    }
  }
}

type AuthUser = { id: number | string; email?: string; name?: string };

function syncIdentity(props: Record<string, unknown>): void {
  const auth = props.auth as { user?: AuthUser | null } | undefined;

  if (auth !== undefined) {
    const user = auth.user;

    telemetry.identify(user ? { ...user, id: String(user.id) } : null);
  }
}

router.on("navigate", (event) => {
  syncSentryIdentity(event.detail.page.props);
  syncIdentity(event.detail.page.props);
  captureFlashedEvents(event.detail.page.props);
  telemetry.pageview(window.location.href);
});

keepComposerState();

createInertiaApp({
  title: (title) => {
    return title ? `${title} - ${appName}` : appName;
  },
  resolve: (name) => {
    // Without the tests, which are stored next to the pages.
    return resolvePageComponent(
      `./pages/${name}.tsx`,
      import.meta.glob<ResolvedComponent>(["./pages/**/*.tsx", "!./pages/**/*.test.tsx"], {
        import: "default",
      }),
    );
  },
  setup({ el, App, props }) {
    syncSentryIdentity(props.initialPage.props);
    syncIdentity(props.initialPage.props);
    captureFlashedEvents(props.initialPage.props);
    telemetry.pageview(window.location.href);
    // Show a reload prompt instead of a white page when a render fails.
    createRoot(el).render(
      <Sentry.ErrorBoundary fallback={<ErrorFallback />}>
        <TooltipProvider>
          <ConfirmationProvider>
            <App {...props} />
          </ConfirmationProvider>
          <AppToaster />
          {asksForConsent && <ConsentManager telemetry={telemetry} privacyUrl={privacyUrl} />}
        </TooltipProvider>
      </Sentry.ErrorBoundary>,
    );
  },
});
