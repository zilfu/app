import type { SpacePermission } from "@/shared/types";
import { useSpace } from "./use-space";

/**
 * The user's permissions in the current space.
 *
 * The owner has all of them, and a member without any can only read.
 */
export function usePermissions() {
  const { space } = useSpace();
  const role = space?.role ?? null;
  const isOwner = role === "owner" || (space?.is_owner ?? false);
  const isManager = role === "manager";
  const permissions = space?.permissions ?? [];

  const can = (permission: SpacePermission): boolean => {
    return isOwner || permissions.includes(permission);
  };

  // Mirrors Space::canManageContentBy().
  const canManageContent =
    can("create_posts") || can("edit_posts") || can("publish_posts") || can("delete_posts");

  return {
    isOwner,
    isManager,
    role,
    permissions,
    can,
    canCreate: can("create_posts"),
    canEdit: can("edit_posts"),
    canPublish: can("publish_posts"),
    canApprove: can("approve_posts"),
    canDelete: can("delete_posts"),
    canManageContent,
    canManageAccounts: can("manage_accounts"),
    canManageTeam: can("manage_team"),
    canManageSettings: isOwner || isManager,
    isReadOnly: !isOwner && permissions.length === 0,
  };
}
