import { getApiReferenceScript } from "~/lib/api-reference.server";

export function loader() {
  return new Response(getApiReferenceScript(), {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
