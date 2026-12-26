/**
 * The page's headline: a greeting for the time of day where the reader is, or
 * a welcome while there is nothing connected to come back to yet.
 */
export function greeting(name: string, now: Date, isNew: boolean): string {
  const firstName = name.trim().split(/\s+/)[0];
  const hour = now.getHours();

  const hello = isNew
    ? "Welcome"
    : hour < 5 || hour >= 18
      ? "Good evening"
      : hour < 12
        ? "Good morning"
        : "Good afternoon";

  return firstName ? `${hello}, ${firstName}` : hello;
}
