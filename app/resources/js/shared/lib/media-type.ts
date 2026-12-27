import type { MediaType } from "@/shared/types";

/** The files we accept. Mirrors config('media.limits.mimes'). */
export const ACCEPTED_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
  "application/pdf",
];

/** The `accept` of a file input. */
export const ACCEPT = ACCEPTED_MIMES.join(",");

/** Mirrors App\Enums\MediaType::fromMime(). */
export function mediaTypeForMime(mime: string): MediaType {
  if (mime.startsWith("video/")) {
    return "video";
  }

  return mime === "application/pdf" ? "document" : "image";
}
