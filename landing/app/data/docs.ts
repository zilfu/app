import { servers } from "../../../openapi.json";

export const appOrigin = (
  import.meta.env.VITE_APP_URL || servers[0].url.replace(/\/api\/?$/, "")
).replace(/\/$/, "");

/** Get the URL of a page of the app. */
export function appUrl(path: string) {
  return `${appOrigin}${path}`;
}
