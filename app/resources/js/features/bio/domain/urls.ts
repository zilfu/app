/** Complete an address typed without its scheme. */
export function withScheme(raw: string): string {
  const value = raw.trim();

  return value === "" || /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

/** Get the URL of a social link. Email addresses open the mail app. */
export function socialUrl(platform: string, raw: string): string {
  if (platform === "email") {
    return `mailto:${raw.trim().replace(/^mailto:/i, "")}`;
  }

  return withScheme(raw);
}

/** Get a URL as people read it, without its scheme. */
export function displayUrl(url: string): string {
  return url.replace(/^(mailto:|https?:\/\/(www\.)?)/i, "").replace(/\/$/, "");
}
