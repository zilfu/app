import { Link, usePage } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Sheet, SheetContent, SheetTitle } from "@zilfu/design/sheet";
import { UserPlusIcon } from "lucide-react";
import { useState } from "react";
import {
  InvitationPanel,
  InvitedAvatar,
  InvitePanel,
  MemberPanel,
  PersonAvatar,
  roleLabel,
  SettingsPage,
  spaceAccessLabel,
  TeamList,
  TeamListRow,
  useTeamActions,
} from "@/features/settings";
import type {
  OrganizationInvitation,
  OrganizationMember,
  OrganizationRoleKey,
  OrganizationRoleOption,
  OrganizationSpace,
} from "@/features/settings";
import { settingsLayout } from "@/layouts/settings-layout";
import { useMediaQuery } from "@/shared/hooks/use-media-query";
import { formatDate } from "@/shared/lib/dates";

interface Props {
  spaces: OrganizationSpace[];
  is_owner: boolean;
  can_manage_team: boolean;
  can_invite_members: boolean;
  owner: { id: number; name: string; email: string };
  roles: OrganizationRoleOption[];
  default_role: OrganizationRoleKey;
  members: { data: OrganizationMember[] };
  invitations: { data: OrganizationInvitation[] };
}

/** What is open next to the list: the invite form, or someone in it. */
type Selection = { type: "invite" } | { type: "member" | "invitation"; id: number };

/** The width from which the open person fits next to the list. */
const ASIDE_QUERY = "(min-width: 1280px)";

/**
 * The organization comes from the shared props.
 *
 * Don't add a page prop with that name, because it would replace the one the sidebar
 * uses.
 */
function TeamSettings(props: Props) {
  const { organization } = usePage().props;

  return organization ? <TeamSettingsPage {...props} organization={organization} /> : null;
}

function TeamSettingsPage({
  organization,
  spaces: allSpaces,
  is_owner,
  can_manage_team,
  can_invite_members,
  owner,
  roles,
  default_role,
  members: { data: members },
  invitations: { data: invitations },
}: Props & { organization: { id: number; name: string } }) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const hasAside = useMediaQuery(ASIDE_QUERY);
  const actions = useTeamActions(organization);

  /** With one workspace there is nothing to choose, unless someone was limited before. */
  const choosesSpaces =
    allSpaces.length > 1 ||
    [...members, ...invitations].some((person) => {
      return person.space_ids !== null;
    });

  const spaces = choosesSpaces ? allSpaces : [];

  const close = () => {
    return setSelection(null);
  };

  const panelFor = (open: Selection) => {
    if (open.type === "invite") {
      return can_invite_members ? (
        <InvitePanel
          organizationId={organization.id}
          roles={roles}
          defaultRole={default_role}
          spaces={spaces}
          onSent={close}
        />
      ) : null;
    }

    if (open.type === "member") {
      const member = members.find(({ id }) => {
        return id === open.id;
      });

      return member ? (
        <MemberPanel
          key={member.id}
          member={member}
          roles={roles}
          spaces={spaces}
          onUpdate={(changes, onError) => {
            return actions.updateMember(member, changes, onError);
          }}
          onRemove={() => {
            return actions.removeMember(member);
          }}
        />
      ) : null;
    }

    const invitation = invitations.find(({ id }) => {
      return id === open.id;
    });

    return invitation ? (
      <InvitationPanel
        invitation={invitation}
        roles={roles}
        spaces={spaces}
        onResend={
          can_invite_members
            ? () => {
                return actions.resendInvitation(invitation);
              }
            : undefined
        }
        onRevoke={() => {
          return actions.revokeInvitation(invitation);
        }}
      />
    ) : null;
  };

  /** Next to the list something is always open, so that its space is never empty. */
  const first: Selection =
    members.length > 0 ? { type: "member", id: members[0].id } : { type: "invite" };

  const chosenPanel = can_manage_team && selection ? panelFor(selection) : null;
  const open = chosenPanel ? selection : hasAside ? first : null;
  const panel = chosenPanel ?? (can_manage_team && hasAside ? panelFor(first) : null);

  const rowFor = (type: "member" | "invitation", id: number) => {
    return {
      selected: panel !== null && open?.type === type && open.id === id,
      onSelect: can_manage_team
        ? () => {
            return setSelection({ type, id });
          }
        : undefined,
    };
  };

  return (
    <SettingsPage
      section="team"
      title="Team"
      description={`Everyone who works in ${organization.name}.`}
      aside={hasAside && panel}
      actions={
        can_manage_team &&
        (can_invite_members ? (
          <Button
            onClick={() => {
              return setSelection({ type: "invite" });
            }}
          >
            <UserPlusIcon />
            Invite
          </Button>
        ) : is_owner ? (
          <Button asChild>
            <Link href="/settings/subscription">Upgrade to invite</Link>
          </Button>
        ) : (
          <p className="max-w-56 text-right text-xs text-muted-foreground">
            Ask the owner to upgrade before inviting teammates.
          </p>
        ))
      }
    >
      <TeamList label="Members">
        <TeamListRow
          avatar={<PersonAvatar id={owner.id} name={owner.name} />}
          title={owner.name}
          subtitle={owner.email}
          role="Owner"
          access={choosesSpaces ? spaceAccessLabel(null, spaces) : undefined}
        />
        {members.map((member) => {
          return (
            <TeamListRow
              key={member.id}
              avatar={<PersonAvatar id={member.id} name={member.name} />}
              title={member.name}
              subtitle={member.email}
              badge={member.is_suspended ? "Suspended" : undefined}
              role={roleLabel(member.role, roles)}
              access={choosesSpaces ? spaceAccessLabel(member.space_ids, spaces) : undefined}
              {...rowFor("member", member.id)}
            />
          );
        })}
      </TeamList>

      {can_manage_team && invitations.length > 0 && (
        <section aria-labelledby="team-invited" className="flex flex-col gap-3">
          <h2 id="team-invited" className="text-sm font-medium">
            Invited
          </h2>
          <TeamList label="Invited">
            {invitations.map((invitation) => {
              return (
                <TeamListRow
                  key={invitation.id}
                  avatar={<InvitedAvatar />}
                  title={invitation.email}
                  subtitle={
                    invitation.is_expired ? (
                      <span className="text-destructive">Expired</span>
                    ) : (
                      `Expires ${formatDate(invitation.expires_at)}`
                    )
                  }
                  role={roleLabel(invitation.role, roles)}
                  access={
                    choosesSpaces ? spaceAccessLabel(invitation.space_ids, spaces) : undefined
                  }
                  {...rowFor("invitation", invitation.id)}
                />
              );
            })}
          </TeamList>
        </section>
      )}

      {!is_owner && (
        <Button variant="outline" className="self-end" onClick={actions.leaveOrganization}>
          Leave {organization.name}
        </Button>
      )}

      {!hasAside && (
        <Sheet
          open={panel !== null}
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              close();
            }
          }}
        >
          <SheetContent
            aria-describedby={undefined}
            className="gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md"
          >
            <SheetTitle className="sr-only">
              {selection?.type === "invite" ? "Invite a teammate" : "Teammate"}
            </SheetTitle>
            {panel}
          </SheetContent>
        </Sheet>
      )}
    </SettingsPage>
  );
}

TeamSettings.layout = settingsLayout;

export default TeamSettings;
