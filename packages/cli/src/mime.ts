/** The MIME types `POST /media/sign` accepts. */
export type UploadMime =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "video/mp4"
  | "video/quicktime"
  | "application/pdf";

/** The API refuses any other type. */
const MIME_BY_EXTENSION: Record<string, UploadMime> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp4: "video/mp4",
  mov: "video/quicktime",
  pdf: "application/pdf",
};

export type MediaType = "image" | "video" | "document";

function extensionOf(value: string): string {
  const withoutQuery = value.split(/[?#]/)[0] ?? "";
  const lastDot = withoutQuery.lastIndexOf(".");

  return lastDot === -1 ? "" : withoutQuery.slice(lastDot + 1).toLowerCase();
}

/** Get the MIME type of a file. */
export function mimeForPath(path: string): UploadMime {
  const mime = MIME_BY_EXTENSION[extensionOf(path)];

  if (!mime) {
    throw new Error(
      `Unsupported file type: ${path}\n` +
        `Zilfu accepts ${Object.keys(MIME_BY_EXTENSION).join(", ")}.`,
    );
  }

  return mime;
}

export function mediaTypeForMime(mime: string): MediaType {
  if (mime.startsWith("video/")) {
    return "video";
  }

  return mime === "application/pdf" ? "document" : "image";
}

/** Get the type of a media URL from its extension. */
export function mediaTypeForUrl(url: string): MediaType {
  const mime = MIME_BY_EXTENSION[extensionOf(url)];

  if (!mime) {
    throw new Error(
      `Cannot tell whether this is an image, a video or a PDF: ${url}\n` +
        `Use a URL ending in ${Object.keys(MIME_BY_EXTENSION).join(", ")}, ` +
        "or upload the file with `zilfu media upload` first.",
    );
  }

  return mediaTypeForMime(mime);
}
