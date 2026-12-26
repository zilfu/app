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

/** Only loaded in local development. */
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
  /** The page to go back to, on small screens. */
  back?: { href: string; label: string };
}) {
  usePoll(60_000, { only: ["platform_incidents"] });

  const banners = useAppBanners();
  const { component, props } = usePage();

  return (
    <PlanPickerProvider>
      <ProductTourProvider>
        <SidebarProvider
          // The banners are fixed, so make room for them here and in everything else that
          // is fixed.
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
          <SidebarInset className="max-md:has-data-[shell=card]:bg-sidebar">
            <MobileBar title={title} back={back} />
            <main className="flex-1 p-4 pt-0">
              {/* A crash in one page keeps the rest of the app. The key clears it on the
                  next page. */}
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
