import { router } from "@inertiajs/react";
import { useConfirmation } from "@/shared/hooks/use-confirmation";
import type {
  OrganizationInvitation,
  OrganizationMember,
  OrganizationRoleKey,
  SpaceIds,
} from "../types";

/** Manage the members, their roles and the invitations of an organization. */
export function useTeamActions(organization: { id: number; name: string }) {
  const { confirm } = useConfirmation();

  const updateMember = (
    member: OrganizationMember,
    changes: { role: OrganizationRoleKey } | { space_ids: SpaceIds },
    onError?: () => void,
  ) => {
    router.patch(`/organizations/${organization.id}/members/${member.id}`, changes, {
      preserveScroll: true,
      onError,
    });
  };

  const removeMember = async (member: OrganizationMember) => {
    if (
      await confirm({
        message: `Remove ${member.name || member.email}?`,
        description: `They immediately lose access to ${organization.name}.`,
        confirmLabel: "Remove",
        destructive: true,
      })
    ) {
      router.delete(`/organizations/${organization.id}/members/${member.id}`, {
        preserveScroll: true,
      });
    }
  };

  const leaveOrganization = async () => {
    if (
      await confirm({
        message: `Leave "${organization.name}"?`,
        description: "You lose access to its workspaces until you are invited again.",
        confirmLabel: "Leave",
        destructive: true,
      })
    ) {
      router.post(`/organizations/${organization.id}/members/leave`);
    }
  };

  const revokeInvitation = async (invitation: OrganizationInvitation) => {
    if (
      await confirm({
        message: `Revoke invitation to ${invitation.email}?`,
        description: "The invitation link stops working.",
        confirmLabel: "Revoke",
        destructive: true,
      })
    ) {
      router.delete(`/organizations/${organization.id}/invitations/${invitation.id}`, {
        preserveScroll: true,
      });
    }
  };

  const resendInvitation = (invitation: OrganizationInvitation) => {
    router.post(
      `/organizations/${organization.id}/invitations/${invitation.id}/resend`,
      undefined,
      {
        preserveScroll: true,
      },
    );
  };

  return {
    updateMember,
    removeMember,
    leaveOrganization,
    revokeInvitation,
    resendInvitation,
  };
}
