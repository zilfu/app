import { getChangelogMarkdown } from "~/lib/changelog.server";

export function loader() {
  return new Response(getChangelogMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
