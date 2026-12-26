import { Link, usePage } from "@inertiajs/react";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@zilfu/design/avatar";
import { Button } from "@zilfu/design/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@zilfu/design/dropdown-menu";
import { SidebarSwitcher, useSidebar } from "@zilfu/design/sidebar";
import {
  Building2Icon,
  CheckIcon,
  LockKeyholeIcon,
  PlusIcon,
  SettingsIcon,
  UserPlusIcon,
} from "lucide-react";
import { Fragment, useState } from "react";
import { SpaceFormDialog } from "@/components/sidebar/space-form-dialog";
import { usePermissions } from "@/shared/hooks/use-permissions";
import { useSpace } from "@/shared/hooks/use-space";
import { cn } from "@/shared/lib/utils";
import type { Space } from "@/shared/types";

/** The most circles in a row, with the "+N" one. */
const MAX_CIRCLES = 3;

type SpaceGroup = { id: number | null; name: string | null; spaces: Space[] };

/**
 * Group the spaces by organization, both in alphabetical order.
 *
 * The current one doesn't move to the top, so the list stays the same after a switch.
 */
export function groupSpacesByOrganization(spaces: Space[]): SpaceGroup[] {
  const groups = new Map<number | null, SpaceGroup>();

  for (const space of spaces) {
    const id = space.organization_id ?? null;
    const group = groups.get(id) ?? { id, name: space.organization_name ?? null, spaces: [] };

    group.spaces.push(space);
    groups.set(id, group);
  }

  for (const group of groups.values()) {
    group.spaces = group.spaces.toSorted((a, b) => {
      return a.name.localeCompare(b.name);
    });
  }

  return [...groups.values()].toSorted((a, b) => {
    return (a.name ?? "").localeCompare(b.name ?? "");
  });
}

function initialsFor(person: { name?: string | null }): string {
  return (person.name?.trim().charAt(0) ?? "").toUpperCase() || "?";
}

function PeopleAvatars({ people }: { people: { id: number; name: string }[] }) {
  if (people.length === 0) {
    return null;
  }

  const overflows = people.length > MAX_CIRCLES;
  const visible = people.slice(0, overflows ? MAX_CIRCLES - 1 : MAX_CIRCLES);
  const overflow = people.length - visible.length;

  return (
    <AvatarGroup className="-space-x-1">
      {visible.map((person) => {
        return (
          <Avatar key={person.id} className="size-5 after:border-border/50">
            <AvatarFallback className="bg-muted/60 text-2xs">{initialsFor(person)}</AvatarFallback>
          </Avatar>
        );
      })}
      {overflow > 0 && (
        <AvatarGroupCount className="size-5 border border-border/50 bg-muted/60 text-2xs">
          +{overflow}
        </AvatarGroupCount>
      )}
    </AvatarGroup>
  );
}

export function SpaceSwitcher() {
  const { isMobile } = useSidebar();
  const { space, spaces, setSpace } = useSpace();
  const { organization, auth } = usePage().props;
  const pausedOrganizations = auth.paused_organizations ?? [];
  const { isOwner, canManageTeam } = usePermissions();
  const [createOpen, setCreateOpen] = useState(false);

  const groups = groupSpacesByOrganization(spaces);
  /** The block above already names a single organization. */
  const showsOrganizationHeadings = groups.length > 1;

  if (!space) {
    return null;
  }

  return (
    <>
      <div className="w-full min-w-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarSwitcher
              aria-label={`Switch workspace: ${space.name}`}
              aria-description={organization?.name}
              title={space.name}
            >
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-sidebar-accent text-sm font-semibold text-sidebar-foreground/80"
              >
                {space.name.charAt(0).toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-1 flex-col text-left">
                {organization && (
                  <span
                    className="truncate eyebrow text-muted-foreground"
                    title={organization.name}
                  >
                    {organization.name}
                  </span>
                )}
                <span className="truncate text-sm leading-5 font-semibold">{space.name}</span>
              </span>
            </SidebarSwitcher>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-80"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            {organization && (
              <>
                <div className="flex items-center gap-3 px-2 pt-2 pb-2.5">
                  <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
                    {organization.logo_url ? (
                      <img src={organization.logo_url} alt="" className="size-full object-cover" />
                    ) : (
                      <Building2Icon className="size-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="grid min-w-0 flex-1 leading-tight">
                    <span className="truncate text-sm font-semibold">{organization.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {organization.space_count}{" "}
                      {organization.space_count === 1 ? "space" : "spaces"}
                      {organization.people.length > 1 && ` · ${organization.people.length} people`}
                    </span>
                  </div>
                  {/** A team of one is only the user. */}
                  {organization.people.length > 1 && <PeopleAvatars people={organization.people} />}
                  {(isOwner || canManageTeam) && (
                    <div className="flex shrink-0 items-center">
                      {isOwner && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-foreground"
                          title="Manage organization"
                          asChild
                        >
                          <Link href="/settings/organization" aria-label="Manage organization">
                            <SettingsIcon className="size-3.5" />
                          </Link>
                        </Button>
                      )}
                      {canManageTeam && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-foreground"
                          title="Invite members"
                          asChild
                        >
                          <Link href="/settings/organization/team" aria-label="Invite members">
                            <UserPlusIcon className="size-3.5" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                <DropdownMenuSeparator />
              </>
            )}
            {!showsOrganizationHeadings && (
              <DropdownMenuLabel className="px-2 pt-2 pb-1 eyebrow text-muted-foreground">
                Spaces
              </DropdownMenuLabel>
            )}
            {groups.map((group) => {
              return (
                <Fragment key={group.id ?? "none"}>
                  {showsOrganizationHeadings && (
                    <DropdownMenuLabel className="px-2 pt-2 pb-1 eyebrow text-muted-foreground">
                      {group.name ?? "Other spaces"}
                    </DropdownMenuLabel>
                  )}
                  {group.spaces.map((s) => {
                    return (
                      <DropdownMenuItem
                        key={s.id}
                        onClick={() => {
                          return setSpace(s.id);
                        }}
                        className="gap-2.5 px-2 py-1.5"
                      >
                        <div
                          className={cn(
                            "flex size-7 shrink-0 items-center justify-center rounded-md border text-xs font-semibold",
                            s.id === space.id
                              ? "bg-sidebar-accent text-sidebar-foreground/80"
                              : "bg-background text-muted-foreground",
                          )}
                        >
                          {s.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                        {s.id === space.id && (
                          <CheckIcon
                            aria-label="Current space"
                            className="size-3.5 shrink-0 text-muted-foreground"
                          />
                        )}
                      </DropdownMenuItem>
                    );
                  })}
                </Fragment>
              );
            })}
            {pausedOrganizations.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="flex items-center gap-1.5 px-2 pt-2 pb-1 eyebrow text-muted-foreground">
                  <LockKeyholeIcon className="size-3" />
                  Paused access
                </DropdownMenuLabel>
                {pausedOrganizations.map((pausedOrganization) => {
                  return (
                    <div key={pausedOrganization.id} className="py-1">
                      <div className="flex items-center justify-between gap-3 px-2 py-1">
                        <span className="min-w-0 truncate text-xs font-medium text-muted-foreground">
                          {pausedOrganization.name}
                        </span>
                        <span className="shrink-0 rounded-full border px-1.5 py-0.5 text-2xs font-medium text-muted-foreground">
                          Paused
                        </span>
                      </div>
                      {pausedOrganization.spaces.length > 0 ? (
                        pausedOrganization.spaces.map((pausedSpace) => {
                          return (
                            <DropdownMenuItem
                              key={pausedSpace.id}
                              disabled
                              className="gap-2 p-2 opacity-60"
                            >
                              <div className="flex size-6 shrink-0 items-center justify-center rounded-md border border-dashed bg-muted/40 text-xs font-medium">
                                {pausedSpace.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="min-w-0 flex-1 truncate font-medium">
                                {pausedSpace.name}
                              </span>
                              <LockKeyholeIcon className="size-3.5 shrink-0" />
                            </DropdownMenuItem>
                          );
                        })
                      ) : (
                        <p className="px-2 py-1 text-xs text-muted-foreground/80">No workspaces</p>
                      )}
                    </div>
                  );
                })}
                <p className="px-2 pt-1 pb-2 text-xs leading-4 text-muted-foreground">
                  Access returns automatically when the owner restores their paid plan.
                </p>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                return setCreateOpen(true);
              }}
              className="gap-2.5 px-2 py-1.5 text-muted-foreground"
            >
              <div className="flex size-7 items-center justify-center rounded-md border border-dashed">
                <PlusIcon className="size-3.5" />
              </div>
              Add space
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <SpaceFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  );
}
