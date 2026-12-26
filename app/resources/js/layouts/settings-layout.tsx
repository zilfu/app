import type { ReactNode } from "react";
import { AppLayout } from "@/layouts/app-layout";

/** The app's shell around one settings section, with the way back to the list on a phone. */
export const settingsLayout = (page: ReactNode) => {
  return <AppLayout back={{ href: "/settings", label: "Settings" }}>{page}</AppLayout>;
};
