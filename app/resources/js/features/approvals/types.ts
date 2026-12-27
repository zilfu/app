export type ApprovalTab = "waiting" | "changes_requested" | "approved";

/** The link through which clients approve posts without an account. */
export type ApprovalLinkState = {
  /** Whether the owner's plan includes it. */
  available: boolean;
  /** Whether the viewer owns the workspace, and can upgrade it. */
  can_upgrade: boolean;
  /** Null while it is turned off. */
  url: string | null;
};

export type ApprovalFilters = {
  tab: ApprovalTab;
  account_ids: string[];
};
