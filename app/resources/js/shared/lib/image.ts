export type MediaTransformConfig = {
  transform: boolean;
  host: string | null;
};

export type ImageTransformOptions = {
  width?: number;
  height?: number;
  quality?: number;
  fit?: "cover" | "contain" | "scale-down" | "crop" | "pad";
  format?: "auto" | "webp" | "avif" | "jpeg";
};

/**
 * Resize an image through Cloudflare.
 *
 * The URL is returned as it is when this is off, or when the image isn't on our media
 * host.
 */
export function buildImageUrl(
  url: string,
  options: ImageTransformOptions,
  config: MediaTransformConfig,
): string {
  if (!config.transform || !config.host || !url.startsWith(config.host)) {
    return url;
  }

  const params = [
    options.width != null && `width=${options.width}`,
    options.height != null && `height=${options.height}`,
    `quality=${options.quality ?? 75}`,
    `format=${options.format ?? "auto"}`,
    options.fit && `fit=${options.fit}`,
  ]
    .filter(Boolean)
    .join(",");

  const base = config.host.replace(/\/+$/, "");
  const path = url.slice(base.length).replace(/^\/+/, "");

  return `${base}/cdn-cgi/image/${params}/${path}`;
}
