import type { OrganizationRole, SpacePermission } from "@/shared/types";

export type OrganizationRoleKey = Exclude<OrganizationRole, "owner">;

export type OrganizationRoleOption = {
  value: OrganizationRoleKey;
  label: string;
  description: string;
};

/** The workspaces that someone can open, or null for all of them. */
export type SpaceIds = number[] | null;

export type OrganizationSpace = { id: number; name: string };

export type OrganizationMember = {
  id: number;
  name: string;
  email: string;
  role: OrganizationRoleKey | null;
  permissions: SpacePermission[];
  space_ids: SpaceIds;
  joined_at?: string | null;
  is_suspended: boolean;
};

export type OrganizationInvitation = {
  id: number;
  email: string;
  role: OrganizationRoleKey | null;
  permissions: SpacePermission[];
  space_ids: SpaceIds;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
  is_expired: boolean;
};

/** The user's own API key. */
export type ApiKey = {
  id: number;
  /** Null when the key can't be decrypted. */
  masked: string | null;
  created_at: string;
  last_used_at: string | null;
};

/** An extra key, which is only shown once. */
export type Token = {
  id: number;
  name: string;
  created_at: string;
  last_used_at: string | null;
};

/** An assistant that signed in through the browser. */
export type ConnectedAssistant = {
  id: string;
  name: string;
  last_used_at: string;
};
