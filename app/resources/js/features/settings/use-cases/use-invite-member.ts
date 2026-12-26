import { useForm } from "@inertiajs/react";
import type { OrganizationRoleKey, SpaceIds } from "../types";

/** Invite someone to the organization, for all of its workspaces or only some. */
export function useInviteMember(
  organizationId: number,
  defaultRole: OrganizationRoleKey,
  onSent?: () => void,
) {
  const form = useForm<{ email: string; role: OrganizationRoleKey; space_ids: SpaceIds }>({
    email: "",
    role: defaultRole,
    space_ids: null,
  });

  const submit = () => {
    form.post(`/organizations/${organizationId}/invitations`, {
      preserveScroll: true,
      onSuccess: () => {
        form.reset("email", "space_ids");
        onSent?.();
      },
    });
  };

  return { form, submit };
}
