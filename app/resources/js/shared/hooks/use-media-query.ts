import { useCallback, useSyncExternalStore } from "react";

/** Determine if the window matches a media query, and follow it when it changes. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia?.(query);

      media?.addEventListener("change", onChange);

      return () => {
        media?.removeEventListener("change", onChange);
      };
    },
    [query],
  );

  return useSyncExternalStore(subscribe, () => {
    return window.matchMedia?.(query).matches ?? false;
  });
}
