import { Button } from "@zilfu/design/button";
import { Field, FieldError, FieldLabel } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import { MailIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";
import { formatDate } from "@/shared/lib/dates";
import type {
  OrganizationInvitation,
  OrganizationMember,
  OrganizationRoleKey,
  OrganizationRoleOption,
  OrganizationSpace,
  SpaceIds,
} from "../types";
import { useInviteMember } from "../use-cases/use-invite-member";
import { InvitedAvatar, PersonAvatar } from "./person-avatar";
import { roleLabel, RolePicker } from "./role-picker";
import { spaceAccessLabel, SpaceAccessSelect } from "./space-access";

interface TeamOptions {
  roles: OrganizationRoleOption[];
  /** The workspaces to choose from. Empty when there is nothing to choose. */
  spaces: OrganizationSpace[];
}

/** Someone on the team, whose role and workspaces are saved as they are chosen. */
export function MemberPanel({
  member,
  roles,
  spaces,
  onUpdate,
  onRemove,
}: TeamOptions & {
  member: OrganizationMember;
  /** The panel shows the change right away, and takes it back when it is refused. */
  onUpdate: (
    changes: { role: OrganizationRoleKey } | { space_ids: SpaceIds },
    onError: () => void,
  ) => void;
  onRemove: () => void;
}) {
  const [role, setRole] = useState(member.role);
  const [spaceIds, setSpaceIds] = useState(member.space_ids);

  return (
    <Panel
      avatar={<PersonAvatar id={member.id} name={member.name} className="data-[size=lg]:size-14" />}
      title={member.name}
      subtitle={member.email}
    >
      <Section title="Role">
        <RolePicker
          role={role}
          roles={roles}
          onChange={(next) => {
            setRole(next);
            onUpdate({ role: next }, () => {
              return setRole(member.role);
            });
          }}
        />
      </Section>

      {spaces.length > 0 && (
        <Section title="Workspaces">
          <SpaceAccessSelect
            spaces={spaces}
            value={spaceIds}
            onChange={(next) => {
              setSpaceIds(next);
              onUpdate({ space_ids: next }, () => {
                return setSpaceIds(member.space_ids);
              });
            }}
          />
          {role === "manager" && spaceIds !== null && <LimitedManagerNote />}
        </Section>
      )}

      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <span className="text-[0.8125rem] text-muted-foreground">
          {member.joined_at && `Joined ${formatDate(member.joined_at)}`}
        </span>
        <Button type="button" variant="outline" className="text-destructive" onClick={onRemove}>
          Remove
        </Button>
      </div>
    </Panel>
  );
}

/** Someone who has not joined yet. */
export function InvitationPanel({
  invitation,
  roles,
  spaces,
  onResend,
  onRevoke,
}: TeamOptions & {
  invitation: OrganizationInvitation;
  /** Left out while the plan has no room for more people. */
  onResend?: () => void;
  onRevoke: () => void;
}) {
  const details = [
    { label: "Role", value: roleLabel(invitation.role, roles) },
    ...(spaces.length > 0
      ? [{ label: "Workspaces", value: spaceAccessLabel(invitation.space_ids, spaces) }]
      : []),
    { label: "Invited", value: formatDate(invitation.created_at) },
    {
      label: invitation.is_expired ? "Expired" : "Expires",
      value: formatDate(invitation.expires_at),
    },
  ];

  return (
    <Panel
      avatar={<InvitedAvatar className="data-[size=lg]:size-14" />}
      title={invitation.email}
      subtitle={invitation.is_expired ? "The invitation expired" : "Has not joined yet"}
    >
      <dl className="divide-y rounded-xl border">
        {details.map(({ label, value }) => {
          return (
            <div key={label} className="flex justify-between gap-4 px-3.5 py-3 text-sm">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right font-medium">{value}</dd>
            </div>
          );
        })}
      </dl>

      <div className="flex gap-2">
        {onResend && (
          <Button type="button" variant="outline" className="flex-1" onClick={onResend}>
            Send again
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="flex-1 text-destructive"
          onClick={onRevoke}
        >
          Revoke
        </Button>
      </div>
    </Panel>
  );
}

export function InvitePanel({
  organizationId,
  roles,
  defaultRole,
  spaces,
  onSent,
}: TeamOptions & {
  organizationId: number;
  defaultRole: OrganizationRoleKey;
  onSent: () => void;
}) {
  const { form, submit } = useInviteMember(organizationId, defaultRole, onSent);
  const onSubmit = useFormSubmission(submit);

  return (
    <form onSubmit={onSubmit}>
      <Panel title="Invite a teammate">
        <Field data-invalid={form.errors.email ? true : undefined}>
          <FieldLabel htmlFor="invite-email">Email</FieldLabel>
          <Input
            id="invite-email"
            type="email"
            autoFocus
            placeholder="teammate@example.com"
            value={form.data.email}
            onChange={(event) => {
              return form.setData("email", event.target.value);
            }}
          />
          {form.errors.email && <FieldError>{form.errors.email}</FieldError>}
        </Field>

        <Section title="Role">
          <RolePicker
            role={form.data.role}
            roles={roles}
            onChange={(role) => {
              return form.setData("role", role);
            }}
          />
          {form.errors.role && <FieldError>{form.errors.role}</FieldError>}
        </Section>

        {spaces.length > 0 && (
          <Section title="Workspaces">
            <SpaceAccessSelect
              spaces={spaces}
              value={form.data.space_ids}
              onChange={(spaceIds) => {
                return form.setData("space_ids", spaceIds);
              }}
            />
            {form.data.role === "manager" && form.data.space_ids !== null && <LimitedManagerNote />}
            {form.errors.space_ids && <FieldError>{form.errors.space_ids}</FieldError>}
          </Section>
        )}

        <Button type="submit" size="lg" disabled={form.processing}>
          <MailIcon />
          Send invitation
        </Button>
      </Panel>
    </form>
  );
}

function LimitedManagerNote() {
  return (
    <p className="text-[0.8125rem] text-muted-foreground">
      A Manager with only some workspaces can't manage the team.
    </p>
  );
}

function Panel({
  avatar,
  title,
  subtitle,
  children,
}: {
  avatar?: ReactNode;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6 p-5 md:px-6 md:pt-6 md:pb-10">
      <header className="flex items-center gap-3.5 pr-8">
        {avatar}
        <div className="flex min-w-0 flex-col">
          <h2 className="truncate text-lg font-medium">{title}</h2>
          {subtitle && <p className="truncate text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </header>
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="text-sm font-medium">{title}</h3>
      {children}
    </section>
  );
}
