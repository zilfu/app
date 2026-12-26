/** Get the greeting for the time of day, or a welcome for a new user. */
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
