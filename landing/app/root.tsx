import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from "react-router";
import { SiteTelemetry } from "~/components/telemetry";
import { ButtonLink } from "~/components/ui/button";
import { Heading } from "~/components/ui/section";
import { PageFrame } from "~/layouts/app-layout";
import { telemetryScript } from "~/lib/telemetry-config";
import { telemetrySettings } from "~/lib/telemetry-config.server";
import type { Route } from "./+types/root";
import "./styles/index.css";

export function loader() {
  return { telemetry: telemetrySettings() };
}

// The settings are the same on every page.
export function shouldRevalidate() {
  return false;
}

export const links: Route.LinksFunction = () => {
  return [
    { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
    { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
    { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
    { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
  ];
};

export function Layout({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");

  return (
    <html lang="en" className="scheme-light">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
        {data && <script dangerouslySetInnerHTML={{ __html: telemetryScript(data.telemetry) }} />}
      </head>
      <body>
        {children}
        <SiteTelemetry />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const missing = isRouteErrorResponse(error) && error.status === 404;
  const stack = import.meta.env.DEV && error instanceof Error ? error.stack : undefined;

  return (
    <PageFrame hour="night">
      <main id="main-content" className="px-4 py-24 sm:px-8 sm:py-36">
        <title>{missing ? "Page not found | Zilfu" : "Something broke | Zilfu"}</title>
        <Heading
          as="h1"
          center
          title={missing ? "Nothing is scheduled here." : "That one is on us."}
          rest={missing ? "The page moved, or never was." : "The page didn't load."}
          lead={
            missing
              ? "Check the address, or start again from one of these."
              : "Try again in a minute. If it keeps happening, write to info@zilfu.app and a person will look at it."
          }
        />
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/" size="lg">
            Go to the home page
          </ButtonLink>
          <ButtonLink href="/docs" look="sky" size="lg">
            Read the docs
          </ButtonLink>
        </div>
        {stack && (
          <pre className="mx-auto mt-12 max-w-4xl overflow-x-auto rounded-2xl bg-mist p-5 text-sm">
            <code>{stack}</code>
          </pre>
        )}
      </main>
    </PageFrame>
  );
}
