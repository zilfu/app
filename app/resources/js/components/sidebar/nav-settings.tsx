import { Link, usePage } from "@inertiajs/react";
import { NavItem, NavListItem } from "@zilfu/design/nav";
import { useSidebar } from "@zilfu/design/sidebar";
import { SettingsIcon } from "lucide-react";
import { usePermissions } from "@/shared/hooks/use-permissions";
import {
  isSettingsPanelOpen,
  SETTINGS_PANEL_PROPS,
  settingsPanelSectionUrl,
} from "@/shared/lib/settings-panel-url";

export function NavSettings() {
  const { url } = usePage();
  const { isMobile, setOpenMobile } = useSidebar();
  const { canManageAccounts, canManageSettings } = usePermissions();
  const isOpen = isSettingsPanelOpen(url);

  return (
    <NavListItem>
      <NavItem asChild active={isOpen}>
        <Link
          href={settingsPanelSectionUrl(
            url,
            canManageAccounts ? "accounts" : canManageSettings ? "posting-times" : "ai-agents",
          )}
          only={SETTINGS_PANEL_PROPS}
          preserveScroll
          preserveState
          data-tour="settings"
          onClick={() => {
            return isMobile && setOpenMobile(false);
          }}
        >
          <SettingsIcon />
          <span>Settings</span>
        </Link>
      </NavItem>
    </NavListItem>
  );
}
