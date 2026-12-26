import { llmsTxt } from "~/lib/llms.server";

const body = llmsTxt();

export function loader() {
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
