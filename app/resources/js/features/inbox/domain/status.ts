/** Mirrors App\Enums\InboxCommentStatus. The UI calls `Archived` "Ignored". */
export const INBOX_STATUS = { Open: 0, Replied: 1, Archived: 2 } as const;

/** Mirrors App\Enums\CommentReplyStatus. */
export const REPLY_STATUS = { Draft: 0, Processing: 1, Published: 2, Error: 3 } as const;
