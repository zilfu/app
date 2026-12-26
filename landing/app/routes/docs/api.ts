import { getApiReferencePage } from "~/lib/api-reference.server";

// Scalar renders the whole page, outside of the site's layout.
export async function loader() {
  return new Response(await getApiReferencePage(), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
