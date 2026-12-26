import { usePage, usePoll } from "@inertiajs/react";
import * as Sentry from "@sentry/react";
import { SidebarInset, SidebarProvider } from "@zilfu/design/sidebar";
import { lazy, Suspense } from "react";
import type { CSSProperties, ReactNode } from "react";
import { APP_BANNER_HEIGHT, AppBanners } from "@/components/app-banners";
import { ErrorFallback } from "@/components/error-fallback";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { MobileBar } from "@/components/sidebar/mobile-bar";
import { OAuthToast } from "@/features/accounts";
import { PlanPickerDialog, TrialOfferDialog } from "@/features/billing";
import { ProductTour } from "@/features/onboarding";
import { useAppBanners } from "@/shared/hooks/use-app-banners";
import { PlanPickerProvider } from "@/shared/hooks/use-plan-picker";
import { ProductTourProvider } from "@/shared/hooks/use-product-tour";

/** Local development only, so its chunk is never fetched anywhere else. */
const DevCommandMenu = lazy(() => {
  return import("@/features/dev-tools").then((m) => {
    return { default: m.DevCommandMenu };
  });
});

export function AppLayout({
  children,
  title,
  back,
}: {
  children: ReactNode;
  title?: string;
  /** For a page one level down: on a phone the bar leads back up instead of opening the sidebar. */
  back?: { href: string; label: string };
}) {
  usePoll(60_000, { only: ["platform_incidents"] });

  const banners = useAppBanners();
  const { component, props } = usePage();

  return (
    <PlanPickerProvider>
      <ProductTourProvider>
        <SidebarProvider
          // The bars are fixed so they span the sidebar as well as the content,
          // which means they occupy no space of their own: the padding reserves
          // the room, and `--app-banner-h` walks everything viewport-anchored —
          // the fixed sidebar, every in-page sticky header — down past the stack.
          className={banners.count > 0 ? "pt-(--app-banner-h)" : undefined}
          style={
            banners.count > 0
              ? ({
                  "--app-banner-h": `calc(${banners.count} * ${APP_BANNER_HEIGHT})`,
                } as CSSProperties)
              : undefined
          }
        >
          <AppBanners banners={banners} />
          <OAuthToast />
          <TrialOfferDialog />
          <PlanPickerDialog />
          <ProductTour />
          {props.dev_tools && (
            <Suspense fallback={null}>
              <DevCommandMenu />
            </Suspense>
          )}
          <AppSidebar />
          {/* Below md a card page paints the inset in its own colour, so the bar
            above it reads as the top of the card rather than a band of chrome. */}
          <SidebarInset className="max-md:has-data-[shell=card]:bg-sidebar">
            <MobileBar title={title} back={back} />
            <main className="flex-1 p-4 pt-0">
              {/* A crash in one page shouldn't take the shell with it — the root
                boundary in app.tsx stays as the backstop for the shell itself.
                Keyed by page component so navigating away clears the fallback;
                query-string changes (filters, pagination) leave it mounted. */}
              <Sentry.ErrorBoundary
                key={component}
                fallback={<ErrorFallback className="min-h-96" />}
              >
                {children}
              </Sentry.ErrorBoundary>
            </main>
          </SidebarInset>
        </SidebarProvider>
      </ProductTourProvider>
    </PlanPickerProvider>
  );
}
