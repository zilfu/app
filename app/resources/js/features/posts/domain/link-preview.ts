/** Punctuation that belongs to the sentence, not to the URL. */
const TRAILING_PUNCTUATION = /[.,;:!?)\]}'"]+$/;

/** Get the first URL of the text, which is the one the platforms preview. */
export function firstUrl(content: string): string | null {
  const match = content.match(/https?:\/\/[^\s<>"']+/i);

  if (!match) {
    return null;
  }

  const url = match[0].replace(TRAILING_PUNCTUATION, "");

  return url.length > 0 ? url : null;
}

/** Determine if a URL looks complete, to skip requests while it is being typed. */
export function isPreviewable(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);

    if (protocol !== "http:" && protocol !== "https:") {
      return false;
    }

    return /\.[a-z]{2,}$/i.test(hostname);
  } catch {
    return false;
  }
}
