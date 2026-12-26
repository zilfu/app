import { useEffect, useRef, useState } from "react";
import { $fetch } from "@/shared/lib/api";
import { firstUrl, isPreviewable } from "../domain/link-preview";

export type LinkPreview = {
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  site_name: string | null;
};

const DEBOUNCE_MS = 800;

/**
 * Get the preview of the first link in the text.
 *
 * Every answer is remembered, and the current preview stays until the next one is there.
 */
export function useLinkPreview(content: string) {
  const url = firstUrl(content);
  const target = url !== null && isPreviewable(url) ? url : null;

  /** The previews by URL. Null means that the page has none. */
  const answered = useRef(new Map<string, LinkPreview | null>());
  const [preview, setPreview] = useState<LinkPreview | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (target === null) {
      setPreview(null);
      setLoading(false);

      return;
    }

    if (answered.current.has(target)) {
      setPreview(answered.current.get(target) ?? null);
      setLoading(false);

      return;
    }

    const controller = new AbortController();

    setLoading(true);

    const timer = setTimeout(() => {
      $fetch<{ preview: LinkPreview | null }>("/link-preview", {
        query: { url: target },
        signal: controller.signal,
      })
        .then((response) => {
          answered.current.set(target, response.preview);
          setPreview(response.preview);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setPreview(null);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [target]);

  return {
    preview,
    /** A preview is never replaced by the loading state. */
    loading: loading && preview === null,
  };
}
