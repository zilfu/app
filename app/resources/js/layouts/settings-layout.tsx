import type { ReactNode } from "react";
import { AppLayout } from "@/layouts/app-layout";

/** The app's layout around a settings page. */
export const settingsLayout = (page: ReactNode) => {
  return <AppLayout back={{ href: "/settings", label: "Settings" }}>{page}</AppLayout>;
};
