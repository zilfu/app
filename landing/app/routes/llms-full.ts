import { llmsFullTxt } from "~/lib/llms.server";
import { getPricing } from "~/lib/pricing.server";

export async function loader() {
  const pricing = await getPricing().catch(() => {
    return null;
  });

  return new Response(llmsFullTxt(pricing), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // Try again soon when the prices were missing.
      "Cache-Control": pricing ? "public, max-age=3600" : "public, max-age=60",
    },
  });
}
