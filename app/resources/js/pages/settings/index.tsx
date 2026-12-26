import { router } from "@inertiajs/react";
import { useEffect } from "react";
import { SettingsList } from "@/features/settings";
import type { SettingsListProps } from "@/features/settings";
import { AppLayout } from "@/layouts/app-layout";
import { useSettingsRail, useSettingsSections } from "@/shared/hooks/use-settings-sections";

/**
 * The list of sections, for a screen too narrow to show it beside one. Where it
 * does fit there is nothing to show here, so this opens the first section.
 */
function Settings(props: SettingsListProps) {
  const hasRail = useSettingsRail();
  const first = useSettingsSections()[0].sections[0].href;

  useEffect(() => {
    if (hasRail) {
      router.visit(first, { replace: true });
    }
  }, [first, hasRail]);

  return hasRail ? null : <SettingsList {...props} />;
}

Settings.layout = (page: React.ReactNode) => {
  return <AppLayout title="Settings">{page}</AppLayout>;
};

export default Settings;
