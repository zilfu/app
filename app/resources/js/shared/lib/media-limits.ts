import { platformNetworkName } from "@/shared/platforms/registry";
import type { Media } from "@/shared/types";
import { mediaTypeForMime } from "./media-type";

export type MediaLimits = {
  mimes: string[];
  /** The size above which a file is refused. */
  upload: { image: number; video: number; document: number };
  image: { max_bytes: number; max_pixels: number };
  video: { max_bytes: number; max_width: number; max_duration: number };
  /** The networks that accept less than that. Mirrors config('media.publish_video'). */
  video_overrides?: Record<
    string,
    Partial<MediaLimits["video"]> & { max_carousel_duration?: number }
  >;
  /** The networks that take PDFs. Mirrors config('media.publish_document'). */
  documents: Record<string, { max_bytes: number }>;
  /** The networks that limit the shape of images. Mirrors config('media.publish_image'). */
  image_shapes?: Record<string, { min_aspect: number; max_aspect: number }>;
};

/**
 * Get the video limits for a post, which are the lowest of its networks.
 *
 * Pass `inCarousel` when the post has other files too.
 */
export function videoLimitsAcross(
  limits: MediaLimits,
  socials: Iterable<string>,
  inCarousel = false,
): MediaLimits["video"] {
  // Apply each network's own limit first, because the general one would always be the
  // lowest.
  const perSocial = [...socials].map((social) => {
    const override = limits.video_overrides?.[social];

    return {
      max_bytes: override?.max_bytes ?? limits.video.max_bytes,
      max_width: override?.max_width ?? limits.video.max_width,
      max_duration:
        (inCarousel ? override?.max_carousel_duration : undefined) ??
        override?.max_duration ??
        limits.video.max_duration,
    };
  });

  if (perSocial.length === 0) {
    return limits.video;
  }

  return {
    max_bytes: Math.min(
      ...perSocial.map((v) => {
        return v.max_bytes;
      }),
    ),
    max_width: Math.min(
      ...perSocial.map((v) => {
        return v.max_width;
      }),
    ),
    max_duration: Math.min(
      ...perSocial.map((v) => {
        return v.max_duration;
      }),
    ),
  };
}

function megabytes(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, "")}MB`;
}

function megapixels(pixels: number): string {
  return `${(pixels / 1_000_000).toFixed(1).replace(/\.0$/, "")}MP`;
}

// Rounded up, so a video just over a limit never reads as equal to it.
function runtime(value: number): string {
  const total = Math.ceil(value);

  if (total < 120) {
    return `${total}s`;
  }

  const rest = total % 60;

  return `${Math.floor(total / 60)} min${rest === 0 ? "" : ` ${rest}s`}`;
}

// Two decimals, as in the limits, without a trailing zero.
function ratio(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, "");
}

function label(media: Media): string {
  return (
    media.name ||
    (media.type === "video" ? "This video" : media.type === "document" ? "This file" : "This image")
  );
}

/**
 * Determine if a video is too wide.
 *
 * Threads allows 1920 pixels, and we can't resize videos. No network limits the height.
 */
function tooWide(media: Media, name: string, limits: { max_width: number }): string | null {
  if ((media.width ?? 0) <= limits.max_width) {
    return null;
  }

  return `${name} is ${media.width}px wide; the maximum is ${limits.max_width}px. Export it narrower and upload it again.`;
}

/**
 * Get why a network won't take the shape of an image, or null.
 *
 * Checked per network, because the others may still accept it. Mirrors
 * MediaLimits::shapeViolation().
 */
export function shapeIssue(media: Media, limits: MediaLimits, social: string): string | null {
  const bounds = limits.image_shapes?.[social];

  if (!bounds || media.type !== "image") {
    return null;
  }

  const { width, height } = media;

  // mediaIssue() handles images without a size.
  if (width == null || height == null || width <= 0 || height <= 0) {
    return null;
  }

  const aspect = width / height;

  if (aspect >= bounds.min_aspect && aspect <= bounds.max_aspect) {
    return null;
  }

  return `${label(media)} is ${width}×${height}px (${ratio(aspect)}:1), which ${platformNetworkName(social)} does not accept: it takes between ${ratio(bounds.min_aspect)}:1 and ${ratio(bounds.max_aspect)}:1. Crop it and upload it again.`;
}

/**
 * Get why a file can't be published, or null.
 *
 * Mirrors the server's MediaLimits, to show the problem before saving. Pass
 * `carouselLimited` when the longest duration only applies to carousels.
 */
export function mediaIssue(
  media: Media,
  limits: MediaLimits,
  carouselLimited = false,
): string | null {
  const isVideo = media.type === "video";
  const name = label(media);

  if (media.mime && !limits.mimes.includes(media.mime)) {
    return `${name} is a ${media.mime} file, which the platforms do not accept. Use JPEG, PNG, WebP, MP4 or PDF.`;
  }

  // documentIssue() handles the rest, because it depends on the networks.
  if (media.type === "document") {
    return null;
  }

  const bounds = isVideo ? limits.video : limits.image;

  // This is our own limit, because images are resized for each network.
  if (media.size != null && media.size > bounds.max_bytes) {
    return isVideo
      ? `${name} is ${megabytes(media.size)}; the maximum is ${megabytes(bounds.max_bytes)}. Compress it and upload it again.`
      : `${name} is ${megabytes(media.size)}, which is more than we can process; the maximum is ${megabytes(bounds.max_bytes)}. Resize it before uploading.`;
  }

  if (!isVideo) {
    // Only the server can measure the file, which it does on save.
    if (media.width == null || media.height == null || media.width <= 0 || media.height <= 0) {
      return null;
    }

    // The memory needed to resize an image depends on its pixels.
    const pixels = media.width * media.height;

    if (pixels <= limits.image.max_pixels) {
      return null;
    }

    return `${name} is ${media.width}×${media.height}px (${megapixels(pixels)}), which is more than we can process; the maximum is ${megapixels(limits.image.max_pixels)}. Resize it before uploading.`;
  }

  const duration = media.duration;

  if (duration != null && duration > limits.video.max_duration) {
    return `${name} runs ${runtime(duration)}; the maximum${carouselLimited ? " in a carousel" : ""} is ${runtime(limits.video.max_duration)}. Trim it and upload it again.`;
  }

  // Allow a video that the server couldn't measure.
  if ((media.width ?? 0) <= 0 || (media.height ?? 0) <= 0) {
    return null;
  }

  return tooWide(media, name, limits.video);
}

/**
 * Get why a PDF can't be published, or null.
 *
 * It is a post of its own, and few networks take one. Mirrors
 * MediaLimits::documentViolation().
 */
function documentIssue(
  media: Media,
  limits: MediaLimits,
  socials: string[],
  inCarousel: boolean,
): string | null {
  if (media.type !== "document") {
    return null;
  }

  const name = label(media);

  const refused = socials.some((social) => {
    return !limits.documents[social];
  });

  if (refused) {
    const networks = new Intl.ListFormat("en").format(
      Object.keys(limits.documents).map(platformNetworkName),
    );

    return `${name} is a PDF, which only ${networks} can publish. Remove the file, or take the other networks off this post.`;
  }

  if (inCarousel) {
    return `${name} is a PDF, which must be the only file in a post. Remove the other files.`;
  }

  const maximum = Math.min(
    ...socials.map((social) => {
      return limits.documents[social].max_bytes;
    }),
  );

  return media.size != null && media.size > maximum
    ? `${name} is ${megabytes(media.size)}; the maximum is ${megabytes(maximum)}. Compress it and upload it again.`
    : null;
}

/**
 * Get why a file can't be uploaded, or null.
 *
 * The server refuses it as well, but only after a request.
 */
export function uploadIssue(file: File, limits: MediaLimits | undefined): string | null {
  if (!limits) {
    return null;
  }

  if (file.type && !limits.mimes.includes(file.type)) {
    return `${file.name} is a ${file.type} file. Use JPEG, PNG, WebP, MP4 or PDF.`;
  }

  const ceiling = limits.upload[mediaTypeForMime(file.type)];

  if (file.size <= ceiling) {
    return null;
  }

  return `${file.name} is ${megabytes(file.size)}, which is more than we accept; the maximum upload is ${megabytes(ceiling)}.`;
}

/** Get the problem of each file that can't be published, by URL. */
export function mediaIssues(
  media: Media[],
  limits: MediaLimits | undefined,
  socials: Iterable<string> = [],
) {
  const issues: Record<string, string> = {};
  const warnings: Record<string, string> = {};

  if (limits) {
    const targets = [...socials];
    const effective = { ...limits, video: videoLimitsAcross(limits, targets, media.length > 1) };

    const carouselLimited =
      effective.video.max_duration < videoLimitsAcross(limits, targets).max_duration;

    for (const item of media) {
      const issue =
        mediaIssue(item, effective, carouselLimited) ??
        documentIssue(item, limits, targets, media.length > 1);

      if (issue) {
        issues[item.url] = issue;
        continue;
      }

      // An error when every network refuses the shape, and otherwise a warning.
      const refusals = targets
        .map((social) => {
          return shapeIssue(item, limits, social);
        })
        .filter((refusal): refusal is string => {
          return refusal !== null;
        });

      if (refusals.length === 0) {
        continue;
      }

      if (refusals.length === targets.length) {
        issues[item.url] = refusals[0];
      } else {
        warnings[item.url] = refusals[0];
      }
    }
  }

  const first = media.find((item) => {
    return issues[item.url];
  });

  const warned = media.find((item) => {
    return warnings[item.url];
  });

  return {
    issues,
    firstIssue: first ? issues[first.url] : null,
    warnings,
    firstWarning: warned ? warnings[warned.url] : null,
  };
}
