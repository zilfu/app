export type BackofficeUserDetail = {
  id: number;
  name: string;
  email: string;
  auth_method: "google" | "email";
  is_admin: boolean;
  email_verified_at: string | null;
  onboarded_at: string | null;
  last_activity_at: string | null;
  created_at: string;
};

/** The pools plus the subscription lifecycle behind them. */
export type BackofficeBilling = BackofficeOrganizationQuota & {
  on_trial: boolean;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  /** The day the access ends, once the subscription is canceled. */
  cancels_at: string | null;
  customer_since: string | null;
  payment_method: { brand: string; last_four: string | null } | null;
  legacy_free_plan_at: string | null;
};

/** Posts written in Zilfu. The imported ones are only counted in `imported`. */
export type BackofficePostTotals = {
  created: number;
  imported: number;
  scheduled: number;
  published_last_30_days: number;
  failed_last_30_days: number;
  last_published_at: string | null;
};

/** The posts created in one way, and how many people did. */
export type BackofficePostSource = {
  source: string;
  posts: number;
  users: number;
};

export type BackofficeRecentPost = {
  id: number;
  excerpt: string;
  status: number;
  status_label: string;
  created_with: string | null;
  error: string | null;
  date: string | null;
  author: { id: number; name: string } | null;
  account: { social: string; display_name: string; handler: string; avatar: string | null } | null;
  space: { id: number; name: string } | null;
};

export type BackofficeAccountStatus = "connected" | "parked" | "disconnected";

export type BackofficeAccountRow = {
  id: number;
  social: string;
  display_name: string;
  handler: string;
  avatar: string | null;
  space: { id: number; name: string };
  status: BackofficeAccountStatus;
  connected_at: string;
  disconnected_at: string | null;
  analytics_fetched_at: string | null;
  published_last_30_days: number;
};

export type BackofficeApiAccess = {
  keys: {
    id: number;
    name: string;
    user: { id: number; name: string | null };
    last_used_at: string | null;
    expires_at: string | null;
    created_at: string;
  }[];
  connections: {
    client: string;
    user: { id: number; name: string | null };
    last_issued_at: string | null;
  }[];
};

export type BackofficeIntegrations = {
  webhooks: {
    id: number;
    host: string;
    events: number;
    is_active: boolean;
    space: string | null;
  }[];
  bio_pages: { id: number; slug: string; url: string; is_enabled: boolean; space: string | null }[];
  shared_reports: { count: number; views: number };
};

export type BackofficeOwnedOrganization = {
  id: number;
  name: string;
  members_count: number;
  spaces_count: number;
  created_at: string;
};

export type BackofficeMembership = {
  organization: BackofficeOrganizationRef;
  owner: { id: number; name: string; email: string } | null;
  role: string;
  joined_at: string | null;
  suspended_at: string | null;
};

/** What is deleted along with a user. */
export type BackofficeDeletionImpact = {
  posts: number;
  posts_in_other_organizations: number;
  organizations: number;
  members_losing_access: number;
  spaces: number;
  accounts: number;
};

/** An organization the user belongs to, with its owner's plan. */
export type BackofficeOrganizationAccess = {
  organization: BackofficeOrganizationRef;
  plan_label: string;
  /** A suspended member has no access. */
  suspended: boolean;
};

export type BackofficeUserRow = {
  id: number;
  name: string;
  email: string;
  created_at: string;
  last_activity_at: string | null;
  /** The user's own plan, not one they get from an organization. */
  plan: string;
  plan_label: string;
  is_gifted: boolean;
  /** The status in Stripe, or null without a subscription. */
  subscription_status: string | null;
  /** Whether the user pays. They can't be deleted in bulk. */
  subscribed: boolean;
  /**
   * The organizations the user belongs to, best plan first. Empty for users with a plan
   * of their own.
   */
  organization_access: BackofficeOrganizationAccess[];
  accounts_count: number;
  /** Null when there is no limit. */
  max_connectable_accounts: number | null;
  posts_used_this_month: number;
  monthly_post_limit: number | null;
  created_posts_count: number;
};

export type BackofficeUserRole = "all" | "solo" | "owner" | "member";

export type BackofficeUserSortKey = "name" | "last_activity" | "joined" | "accounts" | "posts";

export type BackofficeUserFilters = {
  search: string;
  activity: string;
  plan: string;
  access: string;
  accounts: string;
  role: string;
};

export type BackofficeOrganizationRef = {
  id: number;
  name: string;
};

export type BackofficeSpaceOwner = {
  id: number;
  name: string;
  email: string;
};

/**
 * The usage of the owner's plan, across all of their spaces. A null limit means there is
 * none.
 */
export type BackofficeOrganizationQuota = {
  plan: string;
  plan_label: string;
  is_gifted: boolean;
  subscribed: boolean;
  subscription_status: string | null;
  accounts_used: number;
  max_connectable_accounts: number | null;
  posts_used_this_month: number;
  monthly_post_limit: number | null;
};

export type BackofficeOrganizationDetail = {
  id: number;
  name: string;
  timezone: string;
  logo_url: string | null;
  created_at: string;
  owner: BackofficeSpaceOwner & { last_activity_at: string | null };
};

export type BackofficeOrganizationStats = BackofficePostTotals & {
  spaces: number;
  members: number;
};

export type BackofficeInvitation = {
  id: number;
  email: string;
  invited_by: string | null;
  created_at: string;
  expires_at: string | null;
  expired: boolean;
};

export type BackofficeMediaStorage = {
  files_count: number;
  bytes: number;
  unknown_size_count: number;
};

export type BackofficeOrganizationSpace = {
  id: number;
  name: string;
  created_at: string;
  accounts_count: number;
  slots_count: number;
  /** The posts this space used from the owner's plan. */
  posts_this_month: number;
  last_published_at: string | null;
  owner: BackofficeSpaceOwner | null;
  /** False when the space counts toward another owner's plan. */
  owned_by_organization_owner: boolean;
};

export type BackofficeSpace = {
  id: number;
  name: string;
  created_at: string;
  members_count: number;
  accounts_count: number;
  slots_count: number;
  created_posts_count: number;
  imported_posts_count: number;
  owner: BackofficeSpaceOwner | null;
  organization: BackofficeOrganizationRef | null;
};

export type BackofficeOrganizationMember = {
  id: number;
  name: string;
  email: string;
  role: string;
  created_posts_count: number;
  joined_at: string | null;
  last_activity_at: string | null;
  /** Set when the plan no longer covers this member. */
  suspended_at: string | null;
};

export type BackofficePublishedSocialCount = {
  social: string;
  count: number;
};

export type BackofficePostSocialSummary = BackofficePublishedSocialCount & {
  statuses: Record<string, number>;
};

/** Someone with posts in the range. */
export type BackofficePoster = {
  id: number;
  name: string | null;
  email: string | null;
  posts: number;
  published: number;
  failed: number;
  /** The platforms they posted to, busiest first. */
  socials: string[];
  /** How they created their posts, most used first. */
  sources: { source: string; posts: number }[];
};

export type BackofficePosters = {
  total: number;
  top: BackofficePoster[];
};

export type BackofficePublishedPost = {
  id: number;
  created_with: string | null;
  published_at: string | null;
  activity_at: string;
  status: number;
  /** The day in UTC, as in the chart. */
  date: string;
  user: { id: number; name: string; email: string } | null;
  account: {
    id: number;
    social: string;
    display_name: string;
    handler: string;
    avatar: string | null;
  } | null;
  space: { id: number; name: string } | null;
};

export type BackofficePublishedDay = {
  /** The day in UTC, as `YYYY-MM-DD`. */
  date: string;
  count: number;
  statuses: Record<string, number>;
  /** The posts per platform, most first. */
  socials: BackofficePublishedSocialCount[];
};

export type BackofficeWebhookPlatform = {
  platform: string;
  /** `missing` means that the sync found comments no webhook delivered. */
  status: "ok" | "warn" | "dead" | "missing" | "unknown";
  last_received_at: string | null;
  received_24h: number;
  received_7d: number;
  invalid_signature_7d: number;
  /** The number of comments, not events. */
  sync_caught_7d: number;
};

export type BackofficeWebhookEventKind =
  | "received"
  | "sync_caught"
  | "invalid_signature"
  | "verification";

export type BackofficeWebhookEvent = {
  id: number;
  platform: string;
  kind: BackofficeWebhookEventKind;
  /** The number of comments in the event. */
  events_count: number;
  payload: unknown;
  created_at: string | null;
};

/** An empty string means no filter. */
export type BackofficeWebhookFilters = {
  platform: string;
  kind: BackofficeWebhookEventKind | "";
};

/** A feature flag on the flags page. */
export interface BackofficeFlag {
  name: string;
  label: string;
  description: string;
  /** Whether it is on for everyone, whatever each user's own flag is. */
  everyone: boolean;
  /** The number of users it was turned on for. */
  people: number;
}

/** A feature flag on a user's page. */
export interface BackofficeUserFlag {
  name: string;
  label: string;
  description: string;
  everyone: boolean;
  /** The user's own flag. */
  enabled: boolean;
}

/** A social platform, which shows in the app when it is on and has its env variables. */
export interface BackofficePlatform {
  id: string;
  /** Whether it is on for everyone, even when `missing_env` keeps it hidden. */
  enabled: boolean;
  /** The names of the env variables the server still needs. */
  missing_env: string[];
  /** The number of users it was turned on for. */
  people: number;
}

/** A social platform that is off for everyone, on a user's page. */
export interface BackofficeUserPlatform {
  id: string;
  /** Whether this user has it anyway. */
  enabled: boolean;
}
