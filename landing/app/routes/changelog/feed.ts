import { getChangelogFeed } from "~/lib/changelog.server";

export function loader() {
  return new Response(getChangelogFeed(), {
    headers: {
      "Content-Type": "application/atom+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
