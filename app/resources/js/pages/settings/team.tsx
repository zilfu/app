import { Link, usePage } from "@inertiajs/react";
import { Badge } from "@zilfu/design/badge";
import { Button } from "@zilfu/design/button";
import { Empty, EmptyDescription, EmptyMedia, EmptyTitle } from "@zilfu/design/empty";
import { Field, FieldError, FieldGroup, FieldLabel } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@zilfu/design/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@zilfu/design/table";
import { MailIcon, Trash2Icon, UserPlusIcon, UsersIcon } from "lucide-react";
import { useState } from "react";
import {
  MemberPermissionsPopover,
  PermissionBadges,
  RolePermissionsEditor,
  SettingsPage,
  SettingsPanel,
  useInviteMember,
  useTeamActions,
} from "@/features/settings";
import type {
  OrganizationInvitation,
  OrganizationMember,
  OrganizationRoleKey,
  OrganizationRoleOption,
} from "@/features/settings";
import { settingsLayout } from "@/layouts/settings-layout";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";
import { formatDate } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";

interface Props {
  spaces: { id: number; name: string }[];
  is_owner: boolean;
  can_manage_team: boolean;
  can_invite_members: boolean;
  owner: { id: number; name: string; email: string };
  roles: OrganizationRoleOption[];
  default_role: OrganizationRoleKey;
  members: { data: OrganizationMember[] };
  invitations: { data: OrganizationInvitation[] };
}

/**
 * Both tables here read as the posts table does — fixed columns so widths do not
 * shift with the rows, twelve-unit rows, and a tracked-out uppercase header —
 * because a table of people and a table of posts are the same kind of thing to
 * whoever is scanning one.
 */
const TABLE_CLASSES =
  "table-fixed [&_tbody_tr]:h-12 [&_td]:px-3 [&_th]:px-3 @max-xl:[&_td:first-child]:pl-0 @max-xl:[&_td:last-child]:pr-0 @max-xl:[&_th:first-child]:pl-0 @max-xl:[&_th:last-child]:pr-0";

/** A column a narrow panel drops, so the actions stay on screen instead of scrolling out of it. */
const WIDE_ONLY = "@max-xl:hidden";

const TABLE_HEADER_CLASSES = "eyebrow text-muted-foreground [&_tr]:hover:bg-transparent";

/**
 * The organization comes off the shared prop rather than a page prop of its
 * own: `organization` is reserved app-wide, and a page prop of that name
 * shadows the one the sidebar's switcher reads — which is how this page took
 * the switcher down the first time it carried its own.
 *
 * Narrowed here rather than inside, so the page below can take the
 * organization as a plain value. Every route reaching this page resolves an
 * organization, so the null branch is unreachable in practice.
 */
function TeamSettings(props: Props) {
  const { organization } = usePage().props;

  return organization ? <TeamSettingsPage {...props} organization={organization} /> : null;
}

function TeamSettingsPage({
  organization,
  spaces,
  is_owner,
  can_manage_team,
  can_invite_members,
  owner,
  roles,
  default_role,
  members,
  invitations,
}: Props & { organization: { id: number; name: string } }) {
  const memberList = members.data;
  const invitationList = invitations.data;

  const {
    setMemberRole: onRoleSave,
    removeMember: onRemove,
    leaveOrganization: onLeave,
    revokeInvitation: onRevoke,
    resendInvitation: onResend,
  } = useTeamActions(organization, spaces.length);

  /* Said wherever someone decides who to let in: membership is
     organization-wide, so an invitation is not scoped to the space they happen
     to be looking at. */
  const workspaceReach =
    spaces.length === 1
      ? `They reach ${spaces[0]?.name ?? "the workspace"}.`
      : `They reach all ${spaces.length} workspaces, including any added later.`;

  return (
    <SettingsPage
      section="team"
      title="Team"
      description={`Everyone who works in ${organization.name}. ${workspaceReach}`}
      actions={
        can_manage_team &&
        (can_invite_members ? (
          <InviteSheet
            organizationId={organization.id}
            workspaceReach={workspaceReach}
            roles={roles}
            defaultRole={default_role}
          />
        ) : is_owner ? (
          <Button asChild size="sm">
            <Link href="/settings/subscription">Upgrade to invite</Link>
          </Button>
        ) : (
          <p className="max-w-56 text-right text-xs text-muted-foreground">
            Ask the owner to upgrade before inviting teammates.
          </p>
        ))
      }
    >
      <SettingsPanel
        title="Members"
        description="Roles apply everywhere the organization reaches, not per workspace."
        actions={
          <Badge variant="secondary" className="tabular-nums">
            {memberList.length + 1} {memberList.length === 0 ? "person" : "people"}
          </Badge>
        }
      >
        <Table className={TABLE_CLASSES}>
          <TableHeader className={TABLE_HEADER_CLASSES}>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="w-44 @max-xl:w-30">Role</TableHead>
              <TableHead className={cn("w-32", WIDE_ONLY)}>Joined</TableHead>
              <TableHead className="w-20 text-right @max-xl:w-14">
                <span className="@max-xl:sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>
                <Person name={owner.name} email={owner.email} />
              </TableCell>
              <TableCell>
                <Badge variant="secondary">Owner</Badge>
              </TableCell>
              <TableCell className={cn("text-muted-foreground", WIDE_ONLY)}>—</TableCell>
              <TableCell />
            </TableRow>
            {memberList.map((member) => {
              return (
                <TableRow key={member.id}>
                  <TableCell>
                    <Person
                      name={member.name}
                      email={member.email}
                      suspended={member.is_suspended}
                    />
                  </TableCell>
                  <TableCell>
                    {can_manage_team ? (
                      <MemberPermissionsPopover
                        idPrefix={`member-${member.id}`}
                        label={`Role for ${member.email}`}
                        role={member.role}
                        roles={roles}
                        onSave={(role) => {
                          return onRoleSave(member, role);
                        }}
                      />
                    ) : (
                      <PermissionBadges role={member.role} roles={roles} />
                    )}
                  </TableCell>
                  <TableCell className={cn("text-muted-foreground tabular-nums", WIDE_ONLY)}>
                    {formatDate(member.joined_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    {can_manage_team ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          return onRemove(member);
                        }}
                        aria-label={`Remove ${member.email}`}
                      >
                        <Trash2Icon className="size-4" />
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {memberList.length === 0 && (
          <Empty className="border bg-muted/50">
            <EmptyMedia variant="icon">
              <UsersIcon />
            </EmptyMedia>
            <EmptyTitle>No teammates yet</EmptyTitle>
            <EmptyDescription>
              {can_invite_members
                ? "Invite someone and they land in every workspace this organization holds."
                : is_owner
                  ? "Upgrade to a paid plan to invite teammates."
                  : "Only the owner works here so far."}
            </EmptyDescription>
          </Empty>
        )}

        {!is_owner && (
          <div className="flex justify-end border-t pt-4">
            <Button variant="outline" onClick={onLeave}>
              Leave {organization.name}
            </Button>
          </div>
        )}
      </SettingsPanel>

      {can_manage_team && invitationList.length > 0 && (
        <SettingsPanel
          title="Pending invitations"
          description={
            can_invite_members
              ? "Sent, not yet accepted. Resending issues a fresh link and resets the expiry."
              : "Stored until the owner upgrades. You can still revoke an invitation while it is paused."
          }
        >
          <Table className={TABLE_CLASSES}>
            <TableHeader className={TABLE_HEADER_CLASSES}>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead className={cn("w-36", WIDE_ONLY)}>Role</TableHead>
                <TableHead className={cn("w-32", WIDE_ONLY)}>Expires</TableHead>
                <TableHead className="w-44 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invitationList.map((invitation) => {
                return (
                  <TableRow key={invitation.id}>
                    <TableCell>
                      <p className="truncate font-medium">{invitation.email}</p>
                      <p
                        className={cn(
                          "text-xs @xl:hidden",
                          invitation.is_expired ? "text-destructive" : "text-muted-foreground",
                        )}
                      >
                        {invitation.is_expired
                          ? "Expired"
                          : `Expires ${formatDate(invitation.expires_at)}`}
                      </p>
                    </TableCell>
                    <TableCell className={WIDE_ONLY}>
                      <PermissionBadges role={invitation.role} roles={roles} />
                    </TableCell>
                    <TableCell className={cn("tabular-nums", WIDE_ONLY)}>
                      {invitation.is_expired ? (
                        <Badge variant="destructive">Expired</Badge>
                      ) : (
                        <span className="text-muted-foreground">
                          {formatDate(invitation.expires_at)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="space-x-2 text-right">
                      {can_invite_members ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            return onResend(invitation);
                          }}
                        >
                          Resend
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          return onRevoke(invitation);
                        }}
                      >
                        Revoke
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </SettingsPanel>
      )}
    </SettingsPage>
  );
}

/** Name over address, in one cell: a column each left neither enough room beside the settings list. */
function Person({
  name,
  email,
  suspended = false,
}: {
  name: string;
  email: string;
  suspended?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col py-1">
      <span className="flex items-center gap-2 font-medium">
        <span className="truncate">{name}</span>
        {suspended && <Badge variant="outline">Suspended</Badge>}
      </span>
      <span className="truncate text-xs text-muted-foreground">{email}</span>
    </div>
  );
}

/**
 * Inviting is an action, not a setting: it happens once per teammate and then
 * the form is in the way of the roster it sits beside. It opens from the page's
 * own header and closes itself on a successful send.
 */
function InviteSheet({
  organizationId,
  workspaceReach,
  roles,
  defaultRole,
}: {
  organizationId: number;
  workspaceReach: string;
  roles: OrganizationRoleOption[];
  defaultRole: OrganizationRoleKey;
}) {
  const [open, setOpen] = useState(false);

  const { form, submit } = useInviteMember(organizationId, defaultRole, () => {
    return setOpen(false);
  });

  const onInvite = useFormSubmission(submit);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm">
          <UserPlusIcon className="size-4" />
          Invite member
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="gap-0">
        <SheetHeader>
          <SheetTitle>Invite a teammate</SheetTitle>
          <SheetDescription>One invitation, one click. {workspaceReach}</SheetDescription>
        </SheetHeader>
        <form onSubmit={onInvite} className="flex flex-col gap-6 overflow-y-auto p-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="invite-email">Email</FieldLabel>
              <Input
                id="invite-email"
                type="email"
                placeholder="teammate@example.com"
                value={form.data.email}
                onChange={(e) => {
                  return form.setData("email", e.target.value);
                }}
              />
              {form.errors.email && <FieldError>{form.errors.email}</FieldError>}
            </Field>
            <Field>
              <FieldLabel>Role</FieldLabel>
              <RolePermissionsEditor
                idPrefix="invite"
                role={form.data.role}
                roles={roles}
                onChange={(role) => {
                  return form.setData("role", role);
                }}
              />
              {form.errors.role && <FieldError>{form.errors.role}</FieldError>}
            </Field>
            <Button type="submit" disabled={form.processing} className="w-full">
              <MailIcon className="size-4" />
              Send invitation
            </Button>
          </FieldGroup>
        </form>
      </SheetContent>
    </Sheet>
  );
}

TeamSettings.layout = settingsLayout;

export default TeamSettings;
