import { Link, usePage } from "@inertiajs/react";
import { NavItem, NavListItem } from "@zilfu/design/nav";
import { SettingsIcon } from "lucide-react";
import { useSettingsRail, useSettingsSections } from "@/shared/hooks/use-settings-sections";

/** Opens the first section, or the list of sections where that is a page of its own. */
export function NavSettings() {
  const { url } = usePage();
  const groups = useSettingsSections();
  const hasRail = useSettingsRail();
  const path = url.split("?")[0];

  // AI agents has a row of its own.
  const active =
    (path === "/settings" || path.startsWith("/settings/")) && path !== "/settings/ai-agents";

  return (
    <NavListItem>
      <NavItem asChild active={active}>
        <Link href={hasRail ? groups[0].sections[0].href : "/settings"} data-tour="settings">
          <SettingsIcon />
          <span>Settings</span>
        </Link>
      </NavItem>
    </NavListItem>
  );
}
