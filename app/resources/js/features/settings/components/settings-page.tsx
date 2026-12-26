import { Link } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { NavItem, NavLabel, NavList, NavListItem } from "@zilfu/design/nav";
import { ChevronLeftIcon, CircleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";
import { PAGE_SHELL_SCROLLER } from "@/components/page-shell";
import { useAccountAlert } from "@/shared/hooks/use-account-alert";
import { useSettingsSections } from "@/shared/hooks/use-settings-sections";
import type { SettingsSectionId } from "@/shared/hooks/use-settings-sections";
import { cn } from "@/shared/lib/utils";

/**
 * One section of the settings: the list of sections on the sidebar's own
 * surface, and the section on the page's grey beside it.
 *
 * Under 1100px the two do not fit side by side, so the list is a page of its
 * own (`/settings`) and a section shows the way back to it: here from md up,
 * and in the layout's bar below that, where the bar is already on screen.
 */
export function SettingsPage({
  section,
  title,
  description,
  actions,
  children,
}: {
  section: SettingsSectionId;
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex md:absolute md:inset-0">
      <SettingsRail active={section} />

      <div className={PAGE_SHELL_SCROLLER}>
        <div className="mx-auto flex w-full max-w-[51rem] flex-col gap-6 pt-3 pb-12 md:px-8 md:pt-6">
          <Button
            variant="outline"
            className="hidden self-start md:max-[1099px]:inline-flex"
            asChild
          >
            <Link href="/settings">
              <ChevronLeftIcon data-icon="inline-start" />
              Settings
            </Link>
          </Button>

          <header className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex max-w-xl min-w-0 flex-col gap-0.5">
              <h1 className="text-lg font-medium">{title}</h1>
              <p className="text-sm text-pretty text-muted-foreground">{description}</p>
            </div>
            {actions}
          </header>

          {children}
        </div>
      </div>
    </div>
  );
}

function SettingsRail({ active }: { active: SettingsSectionId }) {
  const groups = useSettingsSections();
  const alert = useAccountAlert();

  return (
    <aside className="hidden w-58 shrink-0 flex-col gap-5 overflow-y-auto border-r border-sidebar-border bg-sidebar px-3 pt-6 pb-4 min-[1100px]:flex">
      <p className="px-2 text-lg font-medium">Settings</p>

      <nav aria-label="Settings sections" className="flex flex-col gap-5">
        {groups.map((group) => {
          const labelId = `settings-group-${group.label.toLowerCase()}`;

          return (
            <div key={group.label}>
              <NavLabel id={labelId}>{group.label}</NavLabel>
              <NavList aria-labelledby={labelId}>
                {group.sections.map((section) => {
                  const warning = section.id === "accounts" ? alert : undefined;

                  return (
                    <NavListItem key={section.id}>
                      <NavItem active={section.id === active} asChild>
                        <Link
                          href={section.href}
                          aria-label={warning ? `${section.label} — ${warning.summary}` : undefined}
                        >
                          <section.icon />
                          {section.label}
                          {warning && (
                            <CircleAlertIcon
                              className={cn(
                                "ml-auto",
                                warning.tone === "error"
                                  ? "text-destructive"
                                  : "text-amber-600 dark:text-amber-500",
                              )}
                            />
                          )}
                        </Link>
                      </NavItem>
                    </NavListItem>
                  );
                })}
              </NavList>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
