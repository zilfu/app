import { router, usePage } from "@inertiajs/react";
import { usePermissions } from "./use-permissions";

/**
 * Keep the composer open or closed when a response arrives late.
 *
 * Inertia moves the page to the URL of every response. Posts load in the background, so
 * their URL can be from before the composer closed, which would open it again.
 */
export function keepComposerState() {
  return router.on("beforeUpdate", ({ detail: { page } }) => {
    const current = new URL(window.location.href);
    const next = new URL(page.url, current.origin);

    // From another page, the URL decides whether the composer opens.
    if (current.pathname !== "/posts" || next.pathname !== "/posts") {
      return;
    }

    const open = current.searchParams.get("compose") === "1";

    if (open === (next.searchParams.get("compose") === "1")) {
      return;
    }

    if (open) {
      next.searchParams.set("compose", "1");
    } else {
      next.searchParams.delete("compose");
    }

    page.url = `${next.pathname}${next.search}${next.hash}`;
  });
}

/** Opens the composer from the sidebar, on any page. */
export function useCreatePostDialog() {
  const { url } = usePage();
  const { canCreate } = usePermissions();
  const current = new URL(url, "https://app.local");
  const isPostsPage = current.pathname === "/posts";
  const open = canCreate && isPostsPage && current.searchParams.get("compose") === "1";

  const setOpen = (next: boolean) => {
    if (next && !canCreate) {
      return;
    }

    if (!next && !open) {
      return;
    }

    if (!isPostsPage) {
      router.visit("/posts?compose=1");

      return;
    }

    if (next) {
      current.searchParams.set("compose", "1");
    } else {
      current.searchParams.delete("compose");
    }

    router.replace({
      url: `${current.pathname}${current.search}${current.hash}`,
      preserveState: true,
      preserveScroll: true,
    });
  };

  return [open, setOpen] as const;
}
