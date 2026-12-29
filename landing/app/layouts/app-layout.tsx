import { Outlet, useMatches } from "react-router";
import { SiteFooter } from "~/components/site-footer";
import { SiteHeader } from "~/components/site-header";
import { Gradient, type Tone } from "~/components/ui/gradient";

/** A route picks the gradient behind its page with `export const handle = { tone: "cobalt" }`. */
export type PageHandle = { tone?: Tone };

export function PageFrame({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <div className="relative isolate">
      <a
        className="fixed top-2 left-4 z-100 -translate-y-24 rounded-full bg-ink px-5 py-3 font-medium text-white focus:translate-y-0"
        href="#main-content"
      >
        Skip to content
      </a>
      <div
        className="absolute inset-x-0 top-0 -z-10 h-[62rem] overflow-hidden mask-b-from-45%"
        aria-hidden
      >
        <Gradient tone={tone} eager />
      </div>
      <div className="mx-auto flex min-h-svh max-w-[88rem] flex-col p-2 sm:p-4 lg:px-10 lg:pt-7">
        <div className="flex grow flex-col rounded-3xl bg-sheet pt-3 shadow-[0_0_0_1px_rgb(255_255_255/0.6)] sm:rounded-4xl sm:pt-4">
          <SiteHeader />
          {children}
          <div className="mt-auto">
            <SiteFooter />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const matches = useMatches();
  const tone = (matches.at(-1)?.handle as PageHandle | undefined)?.tone ?? "azure";

  return (
    <PageFrame tone={tone}>
      <Outlet />
    </PageFrame>
  );
}
