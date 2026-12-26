import { usePage } from "@inertiajs/react";
import {
  AtSignIcon,
  BotIcon,
  Building2Icon,
  ClockIcon,
  CodeIcon,
  CreditCardIcon,
  SlidersHorizontalIcon,
  UsersIcon,
  WebhookIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { usePermissions } from "./use-permissions";

export type SettingsSectionId =
  | "general"
  | "accounts"
  | "posting-times"
  | "ai-agents"
  | "organization"
  | "team"
  | "billing"
  | "api"
  | "webhooks";

export interface SettingsSection {
  id: SettingsSectionId;
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface SettingsGroup {
  label: string;
  sections: SettingsSection[];
}

const GROUPS: SettingsGroup[] = [
  {
    label: "Workspace",
    sections: [
      {
        id: "general",
        label: "General",
        href: "/settings/space",
        icon: SlidersHorizontalIcon,
      },
      { id: "accounts", label: "Accounts", href: "/settings/accounts", icon: AtSignIcon },
      {
        id: "posting-times",
        label: "Posting times",
        href: "/settings/posting-times",
        icon: ClockIcon,
      },
      { id: "ai-agents", label: "AI agents", href: "/settings/ai-agents", icon: BotIcon },
    ],
  },
  {
    label: "Organization",
    sections: [
      { id: "organization", label: "Details", href: "/settings/organization", icon: Building2Icon },
      { id: "team", label: "Team", href: "/settings/organization/team", icon: UsersIcon },
      {
        id: "billing",
        label: "Plan & billing",
        href: "/settings/subscription",
        icon: CreditCardIcon,
      },
    ],
  },
  {
    label: "Developers",
    sections: [
      { id: "api", label: "REST API", href: "/settings/api", icon: CodeIcon },
      { id: "webhooks", label: "Webhooks", href: "/settings/webhooks", icon: WebhookIcon },
    ],
  },
];

/**
 * The settings sections this person can open in the current workspace, grouped.
 * Never empty: AI agents and the REST API are about the person, so everyone
 * has them.
 */
export function useSettingsSections(): SettingsGroup[] {
  const { self_hosted: selfHosted } = usePage().props;
  const { isOwner, canManageAccounts, canManageSettings, canManageTeam } = usePermissions();

  const allowed: Record<SettingsSectionId, boolean> = {
    general: canManageSettings,
    accounts: canManageAccounts,
    "posting-times": canManageSettings,
    organization: isOwner,
    team: canManageTeam,
    billing: isOwner && !selfHosted,
    "ai-agents": true,
    api: true,
    webhooks: canManageSettings,
  };

  return GROUPS.map((group) => {
    return {
      label: group.label,
      sections: group.sections.filter((section) => {
        return allowed[section.id];
      }),
    };
  }).filter((group) => {
    return group.sections.length > 0;
  });
}

/**
 * Where there is room for the list of sections beside a section. The same width
 * as the `min-[1100px]:` classes in SettingsPage, which show and hide it.
 */
const RAIL_QUERY = "(min-width: 1100px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia?.(RAIL_QUERY);

  query?.addEventListener("change", onChange);

  return () => {
    query?.removeEventListener("change", onChange);
  };
}

/** Whether the list of sections stands beside the section, rather than on a page of its own. */
export function useSettingsRail(): boolean {
  return useSyncExternalStore(subscribe, () => {
    return window.matchMedia?.(RAIL_QUERY).matches ?? false;
  });
}
