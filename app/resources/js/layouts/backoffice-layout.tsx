import { usePage } from "@inertiajs/react";
import * as Sentry from "@sentry/react";
import { SidebarInset, SidebarProvider } from "@zilfu/design/sidebar";
import type { CSSProperties, ReactNode } from "react";
import { APP_BANNER_HEIGHT, AppBanners } from "@/components/app-banners";
import { ErrorFallback } from "@/components/error-fallback";
import { BackofficeSidebar } from "@/components/sidebar/backoffice-sidebar";
import { MobileBar } from "@/components/sidebar/mobile-bar";
import { useAppBanners } from "@/shared/hooks/use-app-banners";

/** The layout of the backoffice. */
export function BackofficeLayout({ children, title }: { children: ReactNode; title?: string }) {
  const banners = useAppBanners();
  const { component } = usePage();

  return (
    <SidebarProvider
      // The banners are fixed, so make room for them here and in everything else that is
      // fixed.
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
      <BackofficeSidebar />
      <SidebarInset className="max-md:has-data-[shell=card]:bg-sidebar">
        <MobileBar title={title} />
        <main className="flex-1 p-4 pt-0">
          {/* A crash in one page keeps the rest of the app. The key clears it on the next
              page. */}
          <Sentry.ErrorBoundary key={component} fallback={<ErrorFallback className="min-h-96" />}>
            {children}
          </Sentry.ErrorBoundary>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
