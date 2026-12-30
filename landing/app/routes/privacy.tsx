import { LegalPage } from "~/components/legal-page";
import { getLegalPage } from "~/lib/legal.server";
import { createMeta } from "~/lib/meta";
import type { Route } from "./+types/privacy";

export function loader() {
  return getLegalPage("privacy");
}

export const meta: Route.MetaFunction = ({ loaderData }) => {
  if (!loaderData) {
    return [{ title: "Zilfu" }];
  }

  return createMeta({
    title: `${loaderData.title} | Zilfu`,
    description: loaderData.description,
    path: "/privacy",
  });
};

export default function Page({ loaderData }: Route.ComponentProps) {
  return <LegalPage page={loaderData} />;
}
