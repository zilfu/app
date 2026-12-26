import { usePage } from "@inertiajs/react";
import { useMemo } from "react";
import { mediaIssues } from "@/shared/lib/media-limits";
import type { Media } from "@/shared/types";

/** The limits that the server enforces. */
export function useMediaLimits() {
  return usePage().props.media?.limits;
}

/**
 * Get the problems of the attached media.
 *
 * The selected networks (`socials`) decide the limits, because one file must fit them
 * all. A Story has its own limits, named by `limitsKeyFor`.
 */
export function useMediaIssues(media: Media[], socials: string[] = []) {
  const limits = useMediaLimits();
  const key = socials.join(",");

  return useMemo(
    () => {
      return mediaIssues(media, limits, key === "" ? [] : key.split(","));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is the stable form of `socials`
    [media, limits, key],
  );
}
