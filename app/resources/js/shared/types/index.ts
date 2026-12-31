export type User = {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  is_admin: boolean;
};

/** A message, with an optional next step. */
export type FlashMessage = string | { title: string; description?: string | null };

export type SpacePermission =
  | "create_posts"
  | "edit_posts"
  | "publish_posts"
  | "approve_posts"
  | "delete_posts"
  | "manage_accounts"
  | "manage_team";

export type OrganizationRole = "owner" | "creator" | "publisher" | "approver" | "manager";

export type Space = {
  id: number;
  name: string;
  timezone?: string | null;
  user_id?: number;
  is_owner?: boolean;
  /** Null when the permissions don't match a role. */
  role?: OrganizationRole | null;
  permissions?: SpacePermission[];
  /** The organization this space belongs to. */
  organization_id?: number;
  organization_name?: string | null;
};

export type Account = {
  id: number;
  social: string;
  display_name: string;
  handler: string;
  /** Null when the platform gives us no public URL. */
  profile_url?: string | null;
  avatar: string | null;
  is_active: boolean;
  /**
   * When the plan stopped covering this account.
   *
   * Null when the account is active, or when the user switched it off.
   */
  quota_parked_at: string | null;
  disconnected_at: string | null;
  /**
   * The features this account has lost. An empty list can also mean that the platform
   * didn't tell.
   *
   * Mirrors App\Enums\AccountCapability.
   */
  unavailable_capabilities?: AccountCapability[];
};

export type SidebarAccount = Pick<
  Account,
  | "id"
  | "social"
  | "display_name"
  | "handler"
  | "avatar"
  | "is_active"
  | "quota_parked_at"
  | "disconnected_at"
  | "profile_url"
>;

export type PlatformIncident = {
  platform: string;
  name: string;
  source: string;
  source_url: string;
};

export type PlatformProviderStatus = {
  id: string;
  name: string;
  status: "operational" | "degraded" | "unknown";
  status_url: string;
  platforms: string[];
  notices: string[];
  checked_at: string | null;
};

export type AccountCapability = "first_comment" | "inbox" | "post_import";

export type ScheduledComment = {
  id: number;
  content: string;
  status: number;
  delay_minutes: number;
  scheduled_at: string | null;
  published_at: string | null;
  metadata: Record<string, unknown> | null;
  post_id: number;
  account_id: number;
  created_at: string;
  updated_at: string;
};

export type PostMetric = {
  key: string;
  label: string;
  /** Null when the metric has no value, for the reason in `status`. */
  value: number | null;
  status: string;
  reason: string | null;
};

export type Post = {
  created_with?: "web" | "api" | "cli" | "mcp" | "assistant" | "import" | null;
  id: number;
  content: string;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  metadata: Record<string, unknown> | null;
  type?: "text" | MediaType | "carousel";
  analytics: Record<string, number> | null;
  /**
   * The metrics of the account's platform. Only present when the post's account is
   * loaded.
   */
  analytics_metrics?: PostMetric[];
  cluster_id: string;
  account_id: number;
  account: Account;
  children: Post[];
  scheduled_comments?: ScheduledComment[];
  media: Media[];
  review?: PostReview | null;
};

export type ReviewCommentAuthor = {
  /** A client decides through an approval link, without an account. */
  type: "member" | "client";
  name: string | null;
};

export type ReviewComment = {
  id: number;
  body: string;
  author: ReviewCommentAuthor;
  created_at: string;
};

export type PostReview = {
  id: number;
  post_id: number;
  decision: "approved" | "changes_requested" | null;
  publish_now: boolean;
  requested_at: string | null;
  decided_at: string | null;
  scheduled_at: string | null;
  requested_by?: { id: number; name: string | null } | null;
  decided_by?: { type: "member" | "client"; name: string | null } | null;
  comments?: ReviewComment[];
  rounds?: ReviewRound[];
  post?: Post | null;
};

export type ReviewRound = {
  id: number;
  decision: "approved" | "changes_requested";
  publish_now: boolean;
  requested_at: string | null;
  decided_at: string | null;
  scheduled_at: string | null;
  requested_by?: { id: number; name: string | null } | null;
  decided_by?: { id: number; name: string | null } | null;
};

/** Mirrors App\Enums\MediaType. */
export type MediaType = "image" | "video" | "document";

export type Media = {
  id: number;
  type: string;
  url: string;
  name: string | null;
  mime: string;
  /** Null on imported media, which we can't measure. */
  width: number | null;
  height: number | null;
  size: number | null;
  /** In seconds, for videos that the server could measure. */
  duration?: number | null;
  alt: string | null;
  order: number;
};

export type Slot = {
  id: number;
  day_of_week: number;
  time: string;
};

export type PlanKey = "free" | "pro" | "growth" | "business" | "scale";

export type CurrentPlanKey = PlanKey | "none";

/** A plan, from Plan::catalog(). */
export type PlanInfo = {
  key: PlanKey;
  label: string;
  account_limit: number;
  monthly_price_cents: number;
  monthly_post_limit: number | null;
  /** The number of users, including the owner. Null means there is no limit. */
  team_member_limit: number | null;
  trial_available: boolean;
};

export type Quota = {
  subscribed: boolean;
  is_gifted: boolean;
  plan: CurrentPlanKey;
  plan_label: string;
  accounts_used: number;
  max_connectable_accounts: number | null;
  posts_used_this_month: number;
  monthly_post_limit: number | null;
  on_trial: boolean;
  /** In ISO 8601, or null outside of a trial. */
  trial_ends_at: string | null;
  /** Whether there is a card, which a trial turns into a paid plan with. */
  has_payment_method: boolean;
  /** Whether Stripe is retrying a failed payment. The plan stays active meanwhile. */
  past_due: boolean;
};

export type Paginated<T> = {
  data: T[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number | null;
    last_page: number;
    path: string;
    per_page: number;
    to: number | null;
    total: number;
  };
};
