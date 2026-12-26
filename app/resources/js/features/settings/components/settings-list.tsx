import { Link, usePage } from "@inertiajs/react";
import { NavLabel } from "@zilfu/design/nav";
import { ChevronRightIcon } from "lucide-react";
import { useAccountAlert } from "@/shared/hooks/use-account-alert";
import { useSettingsSections } from "@/shared/hooks/use-settings-sections";
import type { SettingsSectionId } from "@/shared/hooks/use-settings-sections";
import { useSpace } from "@/shared/hooks/use-space";
import { cn } from "@/shared/lib/utils";

export interface SettingsListProps {
  slot_count: number | null;
  webhook_count: number | null;
}

type Hint = { text: string; tone?: "error" | "warning" };

/**
 * Every section as a row, for a screen too narrow to keep the list beside the
 * section. Each row says how things stand, so a glance can be the whole visit.
 */
export function SettingsList({ slot_count, webhook_count }: SettingsListProps) {
  const groups = useSettingsSections();
  const hints = useHints({ slot_count, webhook_count });

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 pt-3 pb-12 md:pt-6">
      <h1 className="px-1 text-2xl font-medium">Settings</h1>

      <nav aria-label="Settings sections" className="flex flex-col gap-6">
        {groups.map((group) => {
          const labelId = `settings-list-${group.label.toLowerCase()}`;

          return (
            <div key={group.label}>
              <NavLabel id={labelId} className="px-1 pb-2">
                {group.label}
              </NavLabel>
              <ul
                aria-labelledby={labelId}
                className="divide-y overflow-hidden rounded-xl border bg-card"
              >
                {group.sections.map((section) => {
                  const hint = hints[section.id];

                  return (
                    <li key={section.id}>
                      <Link
                        href={section.href}
                        className="flex h-13 items-center gap-3 px-4 transition-colors outline-none hover:bg-muted focus-visible:shadow-[var(--focus-in)] active:bg-muted"
                      >
                        <section.icon className="size-4.5 shrink-0 text-muted-foreground" />
                        <span className="shrink-0 font-medium">{section.label}</span>
                        <span
                          className={cn(
                            "ml-auto min-w-0 truncate text-sm text-muted-foreground",
                            hint?.tone === "error" && "text-destructive",
                            hint?.tone === "warning" && "text-amber-600 dark:text-amber-500",
                          )}
                        >
                          {hint?.text}
                        </span>
                        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </div>
  );
}

/** How each section stands, in a word or two. A section with nothing to say has none. */
function useHints({
  slot_count,
  webhook_count,
}: SettingsListProps): Partial<Record<SettingsSectionId, Hint>> {
  const { account_alerts, connected_assistants, organization, quota, sidebar_accounts } =
    usePage().props;

  const { space } = useSpace();
  const alert = useAccountAlert();
  const people = organization?.people.length ?? 0;

  return {
    ...(space && { general: { text: space.name } }),
    accounts:
      alert?.tone === "error"
        ? { text: `${account_alerts.disconnected.length} to reconnect`, tone: "error" }
        : alert
          ? { text: "Missing a permission", tone: "warning" }
          : { text: `${sidebar_accounts.length} connected` },
    ...(slot_count !== null && {
      "posting-times": { text: slot_count === 0 ? "None yet" : `${slot_count} a week` },
    }),
    "ai-agents": {
      text:
        connected_assistants.length === 0
          ? "None connected"
          : `${connected_assistants.length} connected`,
    },
    ...(organization && {
      organization: { text: organization.name },
      team: { text: `${people} ${people === 1 ? "person" : "people"}` },
    }),
    ...(quota && { billing: { text: quota.is_gifted ? "Gifted" : quota.plan_label } }),
    ...(webhook_count !== null &&
      webhook_count > 0 && { webhooks: { text: `${webhook_count} active` } }),
  };
}
