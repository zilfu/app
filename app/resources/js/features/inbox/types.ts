/** Mirrors InboxController::TABS. */
export type InboxTab = "unanswered" | "open" | "archived";

export type InboxFilters = {
  tab: InboxTab;
  account_ids: string[];
};

export type InboxComment = {
  id: number;
  status: number;
  remote_comment_id: string;
  remote_parent_id: string | null;
  author_username: string | null;
  author_name: string | null;
  author_avatar: string | null;
  content: string | null;
  permalink: string | null;
  is_verified: boolean;
  remote_created_at: string | null;
  latest_activity_at: string | null;
  account_id: number;
  post_id: number | null;
  account?: {
    id: number;
    social: string;
    display_name: string;
    handler: string;
    avatar: string | null;
  };
  post?: {
    id: number;
    preview: string;
    /** Null when the post isn't published. */
    permalink?: string | null;
    /** The first image or video, only on the open conversation. */
    media?: { url: string; type: string; alt: string | null } | null;
  } | null;
  thread?: ThreadTurn[];
  last_message?: { content: string; is_owned: boolean } | null;
};

/** A comment on the platform, or a reply sent from the app. */
export type ThreadTurn = {
  key: string;
  direction: "incoming" | "outgoing";
  source: "platform" | "app";
  content: string | null;
  at: string | null;
  permalink: string | null;
  author_username: string | null;
  author_name: string | null;
  author_avatar: string | null;
  /** Only set on the first comment. */
  is_verified?: boolean;
  status: number | null;
  error: string | null;
  /** The reply to retry, for one sent from the app. */
  reply_id: number | null;
};
