import { Link, usePage } from "@inertiajs/react";
import { Tabs, TabsList, TabsTrigger } from "@zilfu/design/tabs";
import { Building2Icon, type LucideIcon, UsersIcon } from "lucide-react";
import type { ReactNode } from "react";
import { PageShell, PageShellBody } from "@/components/page-shell";

export type OrganizationSettingsTab = "details" | "team";

const TABS: {
  key: OrganizationSettingsTab;
  label: string;
  href: string;
  icon: LucideIcon;
}[] = [
  { key: "details", label: "Details", href: "/settings/organization", icon: Building2Icon },
  { key: "team", label: "Team", href: "/settings/organization/team", icon: UsersIcon },
];

/**
 * The frame both organization tabs render inside: the shared page header, one
 * strip of tabs, then the tab's own content.
 *
 * The team used to be a page of its own, which put a team under the account's
 * preferences and a brand under the organization's — two headings for two
 * things scoped identically. The tabs are links rather than local state so each
 * one keeps its own URL: the sidebar deep-links straight to the team, and the
 * server sends only the tab being viewed.
 */
export function OrganizationSettingsPage({
  active,
  description,
  actions,
  canManageOrganization,
  canViewMembers,
  children,
}: {
  active: OrganizationSettingsTab;
  description: string;
  actions?: ReactNode;
  canManageOrganization: boolean;
  canViewMembers: boolean;
  children: ReactNode;
}) {
  const { organization } = usePage().props;

  const visible = TABS.filter((tab) => {
    return tab.key === "details" ? canManageOrganization : canViewMembers;
  });

  return (
    <PageShell
      title="Organization"
      description={description}
      actions={actions}
      tabs={
        // The design system tab bar, like every other tab set in the app. Each tab
        // is a link: Inertia does the switching, the bar only shows where you are.
        <Tabs value={active} className="min-w-0 pb-3">
          <TabsList aria-label="Organization sections" className="max-w-full overflow-x-auto">
            {visible.map((tab) => {
              const isActive = tab.key === active;
              const count = tab.key === "team" ? organization?.people.length : undefined;

              return (
                <TabsTrigger key={tab.key} value={tab.key} className="flex-none" asChild>
                  <Link href={tab.href} aria-current={isActive ? "page" : undefined}>
                    <tab.icon />
                    {tab.label}
                    {count !== undefined && (
                      <span className="rounded-full bg-foreground/7 px-1.5 text-xs tabular-nums">
                        {count}
                      </span>
                    )}
                  </Link>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      }
    >
      <PageShellBody>{children}</PageShellBody>
    </PageShell>
  );
}

/**
 * One panel, used by both tabs so a box of settings and a box of people read as
 * the same kind of thing.
 */
export function SettingsPanel({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-base font-medium">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
