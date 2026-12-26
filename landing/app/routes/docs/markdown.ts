import { getDocsMarkdown } from "~/lib/docs.server";
import type { Route } from "./+types/markdown";

export function loader({ params }: Route.LoaderArgs) {
  return new Response(getDocsMarkdown(params.slug), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
