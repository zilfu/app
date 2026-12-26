import { useForm } from "@inertiajs/react";
import type { OrganizationRoleKey } from "../types";

/** Invite someone to the organization, which gives access to all of its spaces. */
export function useInviteMember(
  organizationId: number,
  defaultRole: OrganizationRoleKey,
  onSent?: () => void,
) {
  const form = useForm<{ email: string; role: OrganizationRoleKey }>({
    email: "",
    role: defaultRole,
  });

  const submit = () => {
    form.post(`/organizations/${organizationId}/invitations`, {
      preserveScroll: true,
      onSuccess: () => {
        form.reset("email");
        onSent?.();
      },
    });
  };

  return { form, submit };
}
