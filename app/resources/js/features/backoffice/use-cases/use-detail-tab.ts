import { router, usePage } from "@inertiajs/react";

/**
 * The open tab, stored in the URL.
 *
 * Changing it needs no request, because the page has the data of every tab.
 */
export function useDetailTab<T extends string>(
  tabs: readonly T[],
  fallback: T,
): [T, (next: T) => void] {
  const { url } = usePage();
  const requested = new URL(url, "http://local").searchParams.get("tab");

  const tab =
    tabs.find((t) => {
      return t === requested;
    }) ?? fallback;

  const setTab = (next: T) => {
    const target = new URL(url, "http://local");

    if (next === fallback) {
      target.searchParams.delete("tab");
    } else {
      target.searchParams.set("tab", next);
    }

    router.replace({
      url: target.pathname + target.search,
      preserveScroll: true,
      preserveState: true,
    });
  };

  return [tab, setTab];
}
